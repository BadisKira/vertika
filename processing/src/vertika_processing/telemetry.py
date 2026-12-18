"""Envoi des exceptions du worker à PostHog (désactivé sans POSTHOG_API_KEY)."""

from __future__ import annotations

import logging
from typing import Any

from .config import Settings

log = logging.getLogger(__name__)
_client: Any = None


def init(settings: Settings) -> None:
    global _client
    if not settings.posthog_api_key:
        return
    from posthog import Posthog

    _client = Posthog(settings.posthog_api_key, host=settings.posthog_host)


def capture_exception(exc: BaseException, job: dict[str, Any], step: str | None = None) -> None:
    if _client is None:
        return
    try:
        _client.capture_exception(
            exc,
            distinct_id=job.get("user_id") or "worker",
            properties={
                "job_id": job.get("id"),
                "step": step or job.get("step"),
                "service": "processing",
            },
        )
    except Exception:  # la télémétrie ne doit jamais faire échouer une tâche
        log.debug("PostHog indisponible", exc_info=True)


def shutdown() -> None:
    if _client is not None:
        _client.shutdown()
