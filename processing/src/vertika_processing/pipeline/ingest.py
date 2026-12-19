"""Étape 1 — Vérification : ffprobe lit la durée, les codecs et la résolution."""

from __future__ import annotations

from dataclasses import asdict
from typing import TYPE_CHECKING

from .. import media

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = "probe.json"


def run(ctx: JobContext) -> None:
    result = media.probe(ctx.local_source())
    media.validate_source(result, ctx.settings.min_source_seconds, ctx.settings.max_source_seconds)
    ctx.put_json(OUTPUT, asdict(result) | {"is_vertical": result.is_vertical})
