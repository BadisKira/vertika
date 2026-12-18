"""Orchestration des huit étapes du pipeline.

Chaque étape écrit son résultat dans le stockage (jobs/{job_id}/…). Si ce
fichier existe déjà, l'étape est sautée : une tâche relancée reprend là où
elle s'était arrêtée.
"""

from __future__ import annotations

import json
import logging
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from .. import storage
from ..config import Settings
from . import audio, deliver, ingest, moments, reframe, render, snap, transcribe

log = logging.getLogger(__name__)


@dataclass
class JobContext:
    job: dict[str, Any]
    settings: Settings
    s3: Any
    workdir: Path
    cost: dict[str, Any] = field(default_factory=dict)

    @property
    def job_id(self) -> str:
        return self.job["id"]

    def artifact_key(self, name: str) -> str:
        return storage.job_key(self.job_id, name)

    def local_source(self) -> Path:
        """Fichier source sur le disque du worker, téléchargé au premier appel.

        Chaque étape appelle cette méthode plutôt que de compter sur l'étape
        précédente : une étape sautée à la reprise n'a rien téléchargé.
        """
        key = self.job.get("source_key")
        if not key:
            raise ValueError(f"job {self.job_id} : la source n'a pas de clé de stockage")
        suffix = Path(key).suffix or ".mp4"
        path = self.workdir / f"source{suffix}"
        if not path.exists():
            storage.download(self.s3, self.settings.s3_bucket, key, path)
        return path

    def put_json(self, name: str, data: Any) -> str:
        path = self.workdir / name
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        return storage.upload(
            self.s3, self.settings.s3_bucket, path, self.artifact_key(name), "application/json"
        )


@dataclass(frozen=True)
class Step:
    name: str  # valeur de l'énum job_step
    output: str | None  # fichier de sortie dans jobs/{id}/, None = pas de reprise
    run: Callable[[JobContext], None]


STEPS: list[Step] = [
    Step("ingest", ingest.OUTPUT, ingest.run),
    Step("audio", audio.OUTPUT, audio.run),
    Step("transcribe", transcribe.OUTPUT, transcribe.run),
    Step("moments", moments.OUTPUT, moments.run),
    Step("snap", snap.OUTPUT, snap.run),
    Step("reframe", reframe.OUTPUT, reframe.run),
    Step("render", render.OUTPUT, render.run),
    Step("deliver", deliver.OUTPUT, deliver.run),
]
STEP_NAMES = [s.name for s in STEPS]


def run_job(
    ctx: JobContext,
    on_step: Callable[[str, float], None] | None = None,
    should_continue: Callable[[], bool] | None = None,
) -> None:
    """Exécute les étapes dans l'ordre, en sautant celles déjà faites."""
    start = STEP_NAMES.index(ctx.job.get("step") or "ingest")
    for index, step in enumerate(STEPS[start:], start=start):
        if should_continue and not should_continue():
            raise RuntimeError("Verrou perdu : un autre worker a repris la tâche.")
        if on_step:
            on_step(step.name, index / len(STEPS))
        if step.output and storage.exists(
            ctx.s3, ctx.settings.s3_bucket, ctx.artifact_key(step.output)
        ):
            log.info("job %s : étape %s déjà faite, sautée", ctx.job_id, step.name)
            continue
        log.info("job %s : étape %s", ctx.job_id, step.name)
        step.run(ctx)
