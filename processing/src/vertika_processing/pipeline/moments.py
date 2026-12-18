"""Étape 4 — Choix des moments — à implémenter.

- Envoyer à Gemini Flash la transcription au format « [123.4–127.9] texte », une phrase par ligne.
- Imposer le schéma JSON du document (start_s, end_s, title, hook, reason, score).
- Contrôler bornes, durée et recouvrement ; une seule nouvelle demande en cas d'échec.
- Fichier nommé moments.py et non select.py : ce nom masquerait le module standard select.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = "moments.json"


def run(ctx: JobContext) -> None:
    raise NotImplementedError("Étape 4 — Choix des moments n'est pas encore implémentée")
