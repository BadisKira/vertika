"""Étape 3 — Transcription — à implémenter.

- Envoyer jobs/{id}/audio.mp3 à Groq (whisper-large-v3-turbo) avec l'horodatage par mot.
- Découper l'audio en morceaux de 20 min avec chevauchement si le fichier dépasse la limite de taille de Groq.
- Écrire transcript.json : liste de mots {text, start, end} et de phrases {text, start, end}.
- Erreurs 429 / 503 : lever TemporaryError après 3 essais (2 s, 8 s, 30 s).
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = "transcript.json"


def run(ctx: JobContext) -> None:
    raise NotImplementedError("Étape 3 — Transcription n'est pas encore implémentée")
