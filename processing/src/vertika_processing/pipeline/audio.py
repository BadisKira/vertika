"""Étape 2 — Audio : extraction en mono 16 kHz, le format attendu par Whisper."""

from __future__ import annotations

from typing import TYPE_CHECKING

from .. import media, storage

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = "audio.mp3"


def run(ctx: JobContext) -> None:
    dst = media.extract_audio(ctx.local_source(), ctx.workdir / OUTPUT)
    storage.upload(ctx.s3, ctx.settings.s3_bucket, dst, ctx.artifact_key(OUTPUT), "audio/mpeg")
