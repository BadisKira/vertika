"""Étape 5 — Ajustement des bornes — à implémenter.

- Caler chaque clip sur une fin de phrase ou un silence, dans la durée choisie (options du job).
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = "snap.json"


def run(ctx: JobContext) -> None:
    raise NotImplementedError("Étape 5 — Ajustement des bornes n'est pas encore implémentée")
