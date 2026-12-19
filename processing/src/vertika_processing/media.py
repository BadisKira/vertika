"""Appels à ffprobe et ffmpeg (commandes du niveau 3 du document d'architecture)."""

from __future__ import annotations

import json
import subprocess
from dataclasses import dataclass
from pathlib import Path

from .errors import PermanentError


@dataclass(frozen=True)
class ProbeResult:
    duration_s: float
    width: int | None
    height: int | None
    video_codec: str | None
    audio_codec: str | None
    fps: float | None

    @property
    def has_video(self) -> bool:
        return self.video_codec is not None

    @property
    def has_audio(self) -> bool:
        return self.audio_codec is not None

    @property
    def is_vertical(self) -> bool:
        return bool(self.width and self.height and self.height > self.width)


def _parse_rate(rate: str | None) -> float | None:
    """« 30000/1001 » → 29.97 ; « 0/0 » ou absent → None."""
    if not rate or "/" not in rate:
        return None
    num, den = rate.split("/", 1)
    try:
        n, d = float(num), float(den)
    except ValueError:
        return None
    return round(n / d, 3) if d else None


def parse_probe(data: dict) -> ProbeResult:
    """Transforme la sortie JSON de ffprobe en ProbeResult."""
    streams = data.get("streams") or []
    video = next((s for s in streams if s.get("codec_type") == "video"), None)
    audio = next((s for s in streams if s.get("codec_type") == "audio"), None)
    try:
        duration = float((data.get("format") or {}).get("duration"))
    except (TypeError, ValueError) as exc:
        raise PermanentError("unreadable_file", "durée introuvable") from exc
    return ProbeResult(
        duration_s=duration,
        width=int(video["width"]) if video and video.get("width") else None,
        height=int(video["height"]) if video and video.get("height") else None,
        video_codec=video.get("codec_name") if video else None,
        audio_codec=audio.get("codec_name") if audio else None,
        fps=_parse_rate(video.get("r_frame_rate")) if video else None,
    )


def validate_source(probe: ProbeResult, min_seconds: int, max_seconds: int) -> None:
    """Refuse les fichiers que le pipeline ne sait pas traiter."""
    if not probe.has_video:
        raise PermanentError("no_video_stream", "le fichier ne contient pas de vidéo")
    if not probe.has_audio:
        raise PermanentError("no_audio_stream", "le fichier ne contient pas de piste audio")
    if probe.duration_s <= 0:
        raise PermanentError("empty_video", "durée nulle")
    if probe.duration_s > max_seconds:
        raise PermanentError(
            "source_too_long", f"{probe.duration_s:.0f} s pour une limite de {max_seconds} s"
        )
    if probe.duration_s < min_seconds:
        raise PermanentError(
            "source_too_short", f"{probe.duration_s:.0f} s pour un minimum de {min_seconds} s"
        )


def probe_command(path: Path) -> list[str]:
    return [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration:stream=codec_type,codec_name,width,height,r_frame_rate",
        "-of",
        "json",
        str(path),
    ]


def probe(path: Path) -> ProbeResult:
    proc = subprocess.run(probe_command(path), capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        raise PermanentError("unreadable_file", proc.stderr.strip()[:500])
    return parse_probe(json.loads(proc.stdout or "{}"))


def audio_command(src: Path, dst: Path) -> list[str]:
    """Audio mono 16 kHz en MP3 32 kbit/s : environ 14 Mo par heure."""
    return [
        "ffmpeg",
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-i",
        str(src),
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "libmp3lame",
        "-b:a",
        "32k",
        str(dst),
    ]


def extract_audio(src: Path, dst: Path) -> Path:
    proc = subprocess.run(audio_command(src, dst), capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        raise PermanentError("audio_extraction_failed", proc.stderr.strip()[:500])
    return dst
