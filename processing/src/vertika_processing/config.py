"""Configuration lue dans les variables d'environnement."""

from __future__ import annotations

import os
import socket
from dataclasses import dataclass, field
from pathlib import Path


def _env(name: str, default: str | None = None) -> str | None:
    value = os.environ.get(name)
    return value if value not in (None, "") else default


@dataclass(frozen=True)
class Settings:
    database_url: str | None
    s3_endpoint: str | None
    s3_region: str
    s3_bucket: str
    s3_access_key_id: str | None
    s3_secret_access_key: str | None
    groq_api_key: str | None
    gemini_api_key: str | None
    posthog_api_key: str | None
    posthog_host: str
    worker_id: str
    work_dir: Path
    poll_interval_s: float
    lock_minutes: int
    heartbeat_s: int
    max_source_seconds: int
    cors_allowed_origins: list[str] = field(default_factory=list)

    @classmethod
    def from_env(cls) -> Settings:
        return cls(
            database_url=_env("DATABASE_URL"),
            s3_endpoint=_env("S3_ENDPOINT"),
            s3_region=_env("S3_REGION", "auto") or "auto",
            s3_bucket=_env("S3_BUCKET", "vertika-dev") or "vertika-dev",
            s3_access_key_id=_env("S3_ACCESS_KEY_ID"),
            s3_secret_access_key=_env("S3_SECRET_ACCESS_KEY"),
            groq_api_key=_env("GROQ_API_KEY"),
            gemini_api_key=_env("GEMINI_API_KEY"),
            posthog_api_key=_env("POSTHOG_API_KEY"),
            posthog_host=_env("POSTHOG_HOST", "https://eu.i.posthog.com") or "",
            worker_id=_env("WORKER_ID") or f"{socket.gethostname()}-{os.getpid()}",
            work_dir=Path(_env("WORK_DIR", "/tmp/vertika") or "/tmp/vertika"),
            poll_interval_s=float(_env("POLL_INTERVAL_S", "2") or 2),
            lock_minutes=int(_env("LOCK_MINUTES", "10") or 10),
            heartbeat_s=int(_env("HEARTBEAT_S", "60") or 60),
            # Limite proposée dans le document d'architecture : 3 h par vidéo
            max_source_seconds=int(_env("MAX_SOURCE_SECONDS", "10800") or 10800),
            cors_allowed_origins=[
                o.strip()
                for o in (_env("CORS_ALLOWED_ORIGINS", "http://localhost:5173") or "").split(",")
                if o.strip()
            ],
        )

    def require(self, *names: str) -> None:
        """Lève une erreur claire si une variable indispensable manque."""
        missing = [n for n in names if getattr(self, n) in (None, "")]
        if missing:
            env_names = ", ".join(n.upper() for n in missing)
            raise RuntimeError(f"Variables d'environnement manquantes : {env_names}")
