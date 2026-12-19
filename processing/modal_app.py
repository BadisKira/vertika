"""Déploiement des workers sur Modal.

    modal deploy processing/modal_app.py

L'image est construite à partir du même Dockerfile que le développement
local (étape « prod », la dernière du fichier) : même ffmpeg partout.

Secrets attendus dans le secret Modal « vertika-processing » :
DATABASE_URL, S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID,
S3_SECRET_ACCESS_KEY, GROQ_API_KEY, GEMINI_API_KEY, POSTHOG_API_KEY,
MODAL_DISPATCH_TOKEN.

Facultatifs, pour changer les limites sans redéployer le code (défauts dans
config.LIMIT_DEFAULTS, identiques à apps/web/wrangler.jsonc) :
MAX_SOURCE_SECONDS, MIN_SOURCE_SECONDS, MAX_UPLOAD_BYTES, MAX_CLIPS_PER_JOB.
"""

from __future__ import annotations

import hmac
import os
from pathlib import Path

import modal
from fastapi import Header, HTTPException
from pydantic import BaseModel

ROOT = Path(__file__).resolve().parents[1]

image = modal.Image.from_dockerfile(ROOT / "processing" / "Dockerfile", context_dir=ROOT)
app = modal.App("vertika-processing", image=image)
SECRETS = [modal.Secret.from_name("vertika-processing")]


@app.function(
    secrets=SECRETS,
    cpu=4.0,
    memory=8192,  # Mio
    timeout=60 * 60,  # 60 minutes au plus par tâche
    max_containers=10,  # plafond de workers simultanés, pour borner la facture
)
def process_job(job_id: str) -> str:
    from vertika_processing.worker import run_single

    return run_single(job_id)


@app.function(secrets=SECRETS, schedule=modal.Cron("*/2 * * * *"), timeout=120)
def reap_stale_jobs() -> int:
    """Remet en file les tâches dont le worker a disparu, et relance leur traitement."""
    from vertika_processing import db
    from vertika_processing.config import Settings

    settings = Settings.from_env()
    with db.connect(settings) as conn:
        reaped = db.reap_stale(conn)
        due = conn.execute(
            "SELECT id::text FROM public.jobs WHERE status = 'queued' AND run_after <= now()"
        ).fetchall()
    for row in due:
        process_job.spawn(row["id"])
    return reaped


class DispatchBody(BaseModel):
    job_id: str


@app.function(secrets=SECRETS, timeout=30)
@modal.fastapi_endpoint(method="POST")
def dispatch(body: DispatchBody, authorization: str = Header(default="")) -> dict:
    """Appelé par l'API web juste après la création de la tâche dans Postgres."""
    expected = f"Bearer {os.environ['MODAL_DISPATCH_TOKEN']}"
    if not hmac.compare_digest(authorization.encode(), expected.encode()):
        raise HTTPException(status_code=401, detail="unauthorized")
    process_job.spawn(body.job_id)
    return {"accepted": True, "job_id": body.job_id}
