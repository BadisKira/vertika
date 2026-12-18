"""Étape 8 — Livraison — à implémenter.

- Envoyer clips et miniatures dans clips/{user_id}/{job_id}/{rank}.mp4 et .jpg.
- Insérer les lignes de la table clips, puis laisser le worker passer la tâche en succeeded.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = None


def run(ctx: JobContext) -> None:
    raise NotImplementedError("Étape 8 — Livraison n'est pas encore implémentée")
