import pytest

from vertika_processing import media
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
        ({**PROBE, "format": {"duration": "10801"}}, "video_too_long"),
    ],
)
def test_validate_source_rejects(data, code):
    with pytest.raises(PermanentError) as err:
        media.validate_source(media.parse_probe(data), max_seconds=10800)
    assert err.value.code == code


def test_validate_source_accepts_three_hours_exactly():
    media.validate_source(media.parse_probe({**PROBE, "format": {"duration": "10800"}}), 10800)


def test_audio_command_matches_whisper_format(tmp_path):
    cmd = media.audio_command(tmp_path / "in.mp4", tmp_path / "out.mp3")
    assert cmd[cmd.index("-ac") + 1] == "1"
    assert cmd[cmd.index("-ar") + 1] == "16000"
    assert cmd[cmd.index("-b:a") + 1] == "32k"
    assert "-vn" in cmd
