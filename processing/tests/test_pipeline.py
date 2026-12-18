"""Reprise du pipeline : une étape dont la sortie existe déjà est sautée."""

from pathlib import Path

import pytest

from vertika_processing import pipeline
from vertika_processing.config import Settings
from vertika_processing.pipeline import JobContext, Step


class FakeS3:
    def __init__(self, existing: set[str]):
        self.existing = existing

    def head_object(self, Bucket, Key):
        from botocore.exceptions import ClientError

        if Key not in self.existing:
            raise ClientError({"Error": {"Code": "404"}}, "HeadObject")
        return {}


@pytest.fixture
def ctx(tmp_path, monkeypatch):
    monkeypatch.setenv("S3_BUCKET", "test")
    settings = Settings.from_env()
    job = {"id": "job-1", "step": "ingest", "source_key": "sources/u/s/original.mp4"}
    return JobContext(
        job=job, settings=settings, s3=FakeS3({"jobs/job-1/a.json"}), workdir=Path(tmp_path)
    )


def test_run_job_skips_done_steps_and_reports_progress(ctx, monkeypatch):
    calls: list[str] = []
    steps = [
        Step("ingest", "a.json", lambda c: calls.append("ingest")),
        Step("audio", "b.json", lambda c: calls.append("audio")),
        Step("transcribe", None, lambda c: calls.append("transcribe")),
    ]
    monkeypatch.setattr(pipeline, "STEPS", steps)
    monkeypatch.setattr(pipeline, "STEP_NAMES", [s.name for s in steps])
    progress: list[tuple[str, float]] = []

    pipeline.run_job(ctx, on_step=lambda s, p: progress.append((s, round(p, 2))))

    assert calls == ["audio", "transcribe"]  # ingest déjà fait (a.json existe)
    assert progress == [("ingest", 0.0), ("audio", 0.33), ("transcribe", 0.67)]


def test_run_job_resumes_from_current_step(ctx, monkeypatch):
    calls: list[str] = []
    steps = [
        Step("ingest", None, lambda c: calls.append("ingest")),
        Step("audio", None, lambda c: calls.append("audio")),
    ]
    monkeypatch.setattr(pipeline, "STEPS", steps)
    monkeypatch.setattr(pipeline, "STEP_NAMES", [s.name for s in steps])
    ctx.job["step"] = "audio"

    pipeline.run_job(ctx)

    assert calls == ["audio"]


def test_run_job_stops_when_lock_is_lost(ctx, monkeypatch):
    steps = [Step("ingest", None, lambda c: None)]
    monkeypatch.setattr(pipeline, "STEPS", steps)
    monkeypatch.setattr(pipeline, "STEP_NAMES", ["ingest"])
    with pytest.raises(RuntimeError):
        pipeline.run_job(ctx, should_continue=lambda: False)


def test_steps_follow_job_step_enum():
    """L'ordre doit correspondre à l'énum job_step de la migration SQL."""
    root = Path(__file__).resolve().parents[2]
    migration = next(root.glob("supabase/migrations/*_init.sql"), None)
    if migration is None:  # dans le conteneur, seul processing/ est copié
        pytest.skip("migration SQL absente de ce contexte")
    enum_line = next(
        line for line in migration.read_text().splitlines() if "job_step as enum" in line
    )
    enum_values = [v.strip(" '") for v in enum_line.split("(", 1)[1].rstrip(");").split(",")]
    assert pipeline.STEP_NAMES == enum_values
