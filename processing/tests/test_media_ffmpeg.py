"""Tests qui exécutent vraiment ffmpeg (présent dans l'image Docker)."""

import json
import shutil
import subprocess

import pytest

from vertika_processing import media
from vertika_processing.errors import PermanentError

pytestmark = [
    pytest.mark.ffmpeg,
    pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="ffmpeg absent"),
]


@pytest.fixture
def sample_video(tmp_path):
    """Vidéo de 3 s, 640 × 360, avec une piste audio, générée par ffmpeg."""
    path = tmp_path / "sample.mp4"
    subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-loglevel",
            "error",
            "-y",
            "-f",
            "lavfi",
            "-i",
            "testsrc=size=640x360:rate=25:duration=3",
            "-f",
            "lavfi",
            "-i",
            "sine=frequency=440:duration=3",
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-shortest",
            str(path),
        ],
        check=True,
    )
    return path


def test_probe_real_file(sample_video):
    result = media.probe(sample_video)
    assert result.duration_s == pytest.approx(3.0, abs=0.1)
    assert (result.width, result.height) == (640, 360)
    assert result.has_audio and result.has_video


def test_extract_audio_produces_mono_16k(sample_video, tmp_path):
    out = media.extract_audio(sample_video, tmp_path / "audio.mp3")
    proc = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "stream=codec_name,channels,sample_rate",
            "-of",
            "json",
            str(out),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    stream = json.loads(proc.stdout)["streams"][0]
    assert stream["codec_name"] == "mp3"
    assert int(stream["channels"]) == 1
    assert int(stream["sample_rate"]) == 16000


def test_probe_garbage_file_is_permanent(tmp_path):
    bad = tmp_path / "bad.mp4"
    bad.write_bytes(b"not a video")
    with pytest.raises(PermanentError) as err:
        media.probe(bad)
    assert err.value.code == "unreadable_file"
