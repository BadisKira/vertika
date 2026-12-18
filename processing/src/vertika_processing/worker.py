"""Point d'entrée du worker.

python -m vertika_processing.worker              boucle : prend les tâches en file
                                                 (développement local, serveur dédié)
python -m vertika_processing.worker --job <id>   traite une seule tâche (appel depuis Modal)
"""

from __future__ import annotations

import argparse
import logging
import shutil
import signal
import threading
import time
from typing import Any

from . import db, storage, telemetry
from .config import Settings
from .errors import PermanentError, TemporaryError
from .pipeline import JobContext, run_job

log = logging.getLogger("vertika.worker")
_stop = threading.Event()
REAP_EVERY_S = 60


class Heartbeat(threading.Thread):
    """Prolonge le verrou de la tâche toutes les HEARTBEAT_S secondes.

    Utilise sa propre connexion : la connexion principale peut être occupée
    par une requête longue de l'étape en cours.
    """

    def __init__(self, settings: Settings, job_id: str) -> None:
        super().__init__(name=f"heartbeat-{job_id}", daemon=True)
        self.settings = settings
        self.job_id = job_id
        self.lost = threading.Event()
        self._done = threading.Event()

    def run(self) -> None:
        with db.connect(self.settings) as conn:
            while not self._done.wait(self.settings.heartbeat_s):
                if not db.heartbeat(
                    conn, self.job_id, self.settings.worker_id, self.settings.lock_minutes
                ):
                    log.error("job %s : verrou perdu", self.job_id)
                    self.lost.set()
                    return

    def stop(self) -> None:
        self._done.set()
        self.join(timeout=5)


def process(job: dict[str, Any], settings: Settings, conn: Any, s3: Any) -> str:
    """Exécute une tâche déjà réclamée et enregistre son issue. Renvoie le statut final."""
    job_id = job["id"]
    workdir = settings.work_dir / job_id
    workdir.mkdir(parents=True, exist_ok=True)
    heartbeat = Heartbeat(settings, job_id)
    heartbeat.start()
    ctx = JobContext(job=job, settings=settings, s3=s3, workdir=workdir)
    current = {"step": job.get("step")}

    def on_step(step: str, progress: float) -> None:
        current["step"] = step
        db.set_step(conn, job_id, step, progress)

    try:
        run_job(ctx, on_step=on_step, should_continue=lambda: not heartbeat.lost.is_set())
    except PermanentError as exc:
        log.warning("job %s : échec définitif (%s)", job_id, exc.code)
        db.fail(conn, job_id, exc.code, exc.detail)
        return "failed"
    except NotImplementedError as exc:
        # En développement : une étape manquante fait échouer la tâche
        # (crédits rendus) au lieu de la relancer trois fois.
        log.warning("job %s : %s", job_id, exc)
        db.fail(conn, job_id, "not_implemented", str(exc))
        return "failed"
    except TemporaryError as exc:
        log.warning("job %s : erreur temporaire (%s)", job_id, exc.code)
        return db.retry_or_fail(conn, job_id, exc.code, exc.detail)
    except Exception as exc:
        log.exception("job %s : erreur inattendue à l'étape %s", job_id, current["step"])
        telemetry.capture_exception(exc, job, current["step"])
        return db.retry_or_fail(conn, job_id, "unexpected_error", repr(exc))
    else:
        db.succeed(conn, job_id, ctx.cost)
        log.info("job %s : terminé", job_id)
        return "succeeded"
    finally:
        heartbeat.stop()
        shutil.rmtree(workdir, ignore_errors=True)


def run_single(job_id: str, settings: Settings | None = None) -> str:
    """Traite la tâche confiée par l'API. Utilisé par Modal."""
    settings = settings or Settings.from_env()
    telemetry.init(settings)
    s3 = storage.make_client(settings)
    try:
        with db.connect(settings) as conn:
            job = db.claim_by_id(conn, job_id, settings.worker_id, settings.lock_minutes)
            if job is None:
                log.info("job %s : déjà pris ou pas encore disponible", job_id)
                return "skipped"
            return process(job, settings, conn, s3)
    finally:
        telemetry.shutdown()


def run_loop(settings: Settings | None = None) -> None:
    """Prend les tâches en file jusqu'à l'arrêt du processus."""
    settings = settings or Settings.from_env()
    telemetry.init(settings)
    s3 = storage.make_client(settings)
    log.info("worker %s démarré", settings.worker_id)
    last_reap = 0.0
    try:
        with db.connect(settings) as conn:
            while not _stop.is_set():
                if time.monotonic() - last_reap > REAP_EVERY_S:
                    if reaped := db.reap_stale(conn):
                        log.info("%s tâche(s) au verrou expiré traitée(s)", reaped)
                    last_reap = time.monotonic()
                job = db.claim_next(conn, settings.worker_id, settings.lock_minutes)
                if job is None:
                    _stop.wait(settings.poll_interval_s)
                    continue
                process(job, settings, conn, s3)
    finally:
        telemetry.shutdown()
        log.info("worker %s arrêté", settings.worker_id)


def _request_stop(signum: int, _frame: Any) -> None:
    log.info("signal %s reçu : arrêt après la tâche en cours", signum)
    _stop.set()


def main() -> None:
    parser = argparse.ArgumentParser(description="Worker de traitement Vertika")
    parser.add_argument("--job", help="identifiant d'une tâche à traiter, puis quitter")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    signal.signal(signal.SIGTERM, _request_stop)
    signal.signal(signal.SIGINT, _request_stop)
    if args.job:
        run_single(args.job)
    else:
        run_loop()


if __name__ == "__main__":
    main()
