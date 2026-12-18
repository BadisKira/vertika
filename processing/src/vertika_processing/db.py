"""Accès à la table jobs. La logique transactionnelle (remboursement, remise
en file) vit dans les fonctions SQL de la migration initiale."""

from __future__ import annotations

from typing import Any


import psycopg
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb

from .config import Settings

_JOB_COLUMNS = """
  j.id::text, j.user_id::text, j.source_id::text, j.status::text, j.step::text,
  j.options, j.attempts, j.max_attempts, j.credits_reserved,
  s.s3_key AS source_key, s.duration_s
"""


def connect(settings: Settings) -> psycopg.Connection:
    settings.require("database_url")
    return psycopg.connect(settings.database_url, autocommit=True, row_factory=dict_row)


def claim_by_id(conn: psycopg.Connection, job_id: str, worker_id: str, lock_minutes: int):
    """Réclame la tâche confiée par l'API. None si un autre worker l'a déjà."""
    return conn.execute(
        f"""
        WITH claimed AS (
          UPDATE public.jobs
          SET status = 'running', attempts = attempts + 1,
              locked_by = %(worker)s, locked_until = now() + make_interval(mins => %(lock)s)
          WHERE id = %(id)s AND status = 'queued' AND run_after <= now()
          RETURNING *
        )
        SELECT {_JOB_COLUMNS} FROM claimed j JOIN public.sources s ON s.id = j.source_id
        """,
        {"id": job_id, "worker": worker_id, "lock": lock_minutes},
    ).fetchone()


def claim_next(conn: psycopg.Connection, worker_id: str, lock_minutes: int):
    """Mode « worker en continu » : prend la plus ancienne tâche disponible."""
    return conn.execute(
        f"""
        WITH claimed AS (
          UPDATE public.jobs
          SET status = 'running', attempts = attempts + 1,
              locked_by = %(worker)s, locked_until = now() + make_interval(mins => %(lock)s)
          WHERE id = (
            SELECT id FROM public.jobs
            WHERE status = 'queued' AND run_after <= now()
            ORDER BY created_at
            FOR UPDATE SKIP LOCKED
            LIMIT 1
          )
          RETURNING *
        )
        SELECT {_JOB_COLUMNS} FROM claimed j JOIN public.sources s ON s.id = j.source_id
        """,
        {"worker": worker_id, "lock": lock_minutes},
    ).fetchone()


def heartbeat(conn: psycopg.Connection, job_id: str, worker_id: str, lock_minutes: int) -> bool:
    """Prolonge le verrou. False si la tâche ne nous appartient plus."""
    cur = conn.execute(
        """
        UPDATE public.jobs SET locked_until = now() + make_interval(mins => %s)
        WHERE id = %s AND locked_by = %s AND status = 'running'
        """,
        (lock_minutes, job_id, worker_id),
    )
    return cur.rowcount == 1


def set_step(conn: psycopg.Connection, job_id: str, step: str, progress: float) -> None:
    conn.execute(
        "UPDATE public.jobs SET step = %s, progress = %s WHERE id = %s",
        (step, progress, job_id),
    )


def succeed(conn: psycopg.Connection, job_id: str, cost: dict[str, Any] | None = None) -> None:
    conn.execute(
        """
        UPDATE public.jobs
        SET status = 'succeeded', progress = 1, finished_at = now(),
            locked_by = NULL, locked_until = NULL, cost = cost || %s::jsonb
        WHERE id = %s AND status = 'running'
        """,
        (Jsonb(cost or {}), job_id),
    )


def fail(conn: psycopg.Connection, job_id: str, code: str, detail: str = "") -> None:
    conn.execute("SELECT public.fail_job(%s, %s, %s)", (job_id, code, detail[:2000]))


def retry_or_fail(conn: psycopg.Connection, job_id: str, code: str, detail: str = "") -> str:
    row = conn.execute(
        "SELECT public.retry_or_fail_job(%s, %s, %s)::text AS status",
        (job_id, code, detail[:2000]),
    ).fetchone()
    return row["status"] if row else "unknown"


def reap_stale(conn: psycopg.Connection) -> int:
    row = conn.execute("SELECT public.reap_stale_jobs() AS n").fetchone()
    return int(row["n"]) if row else 0
