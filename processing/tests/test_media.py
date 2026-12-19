import pytest

from vertika_processing import media
from vertika_processing.config import LIMIT_DEFAULTS, Settings
from vertika_processing.errors import PermanentError

PROBE = {
    "streams": [
        {
            "codec_type": "video",
            "codec_name": "h264",
            "width": 1920,
            "height": 1080,
            "r_frame_rate": "30000/1001",
        },
        {"codec_type": "audio", "codec_name": "aac", "r_frame_rate": "0/0"},
    ],
    "format": {"duration": "251.300000"},
}


def test_parse_probe_reads_streams():
    result = media.parse_probe(PROBE)
    assert result.duration_s == pytest.approx(251.3)
    assert (result.width, result.height) == (1920, 1080)
    assert result.video_codec == "h264" and result.audio_codec == "aac"
    assert result.fps == pytest.approx(29.97)
    assert not result.is_vertical


def test_parse_probe_without_duration_is_permanent_error():
    with pytest.raises(PermanentError) as err:
        media.parse_probe({"streams": [], "format": {}})
    assert err.value.code == "unreadable_file"


@pytest.mark.parametrize(
    ("data", "code"),
    [
        ({"streams": [PROBE["streams"][1]], "format": {"duration": "10"}}, "no_video_stream"),
        ({"streams": [PROBE["streams"][0]], "format": {"duration": "10"}}, "no_audio_stream"),
        ({**PROBE, "format": {"duration": "3660"}}, "source_too_long"),  # 61 min
        ({**PROBE, "format": {"duration": "3600.5"}}, "source_too_long"),
        ({**PROBE, "format": {"duration": "119"}}, "source_too_short"),  # 1 min 59
    ],
)
def test_validate_source_rejects(data, code, monkeypatch):
    for name in LIMIT_DEFAULTS:
        monkeypatch.delenv(name, raising=False)
    settings = Settings.from_env()
    with pytest.raises(PermanentError) as err:
        media.validate_source(
            media.parse_probe(data), settings.min_source_seconds, settings.max_source_seconds
        )
    assert err.value.code == code


@pytest.mark.parametrize("duration", ["120", "3600"])
def test_validate_source_accepts_bounds(duration):
    media.validate_source(media.parse_probe({**PROBE, "format": {"duration": duration}}), 120, 3600)


def test_limits_default_values(monkeypatch):
    for name in LIMIT_DEFAULTS:
        monkeypatch.delenv(name, raising=False)
    settings = Settings.from_env()
    assert settings.max_source_seconds == 3600
    assert settings.min_source_seconds == 120
    assert settings.max_upload_bytes == 4 * 1024**3
    assert settings.max_clips_per_job == 5


def test_limits_read_from_env(monkeypatch):
    monkeypatch.setenv("MAX_SOURCE_SECONDS", "1800")
    assert Settings.from_env().max_source_seconds == 1800


@pytest.mark.parametrize("value", ["abc", "0", "-5"])
def test_invalid_limit_stops_startup(monkeypatch, value):
    monkeypatch.setenv("MAX_CLIPS_PER_JOB", value)
    with pytest.raises(RuntimeError, match="MAX_CLIPS_PER_JOB"):
        Settings.from_env()


def test_audio_command_matches_whisper_format(tmp_path):
    cmd = media.audio_command(tmp_path / "in.mp4", tmp_path / "out.mp3")
    assert cmd[cmd.index("-ac") + 1] == "1"
    assert cmd[cmd.index("-ar") + 1] == "16000"
    assert cmd[cmd.index("-b:a") + 1] == "32k"
    assert "-vn" in cmd
