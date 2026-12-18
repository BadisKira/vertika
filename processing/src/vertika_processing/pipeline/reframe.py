"""Étape 6 — Recadrage 9:16 — à implémenter.

- Vidéo déjà verticale (probe.json, is_vertical) : pas de recadrage.
- Changements de plan : PySceneDetect, ContentDetector.
- Visages : MediaPipe 1.x, API Tasks (mediapipe.tasks.python.vision.FaceDetector).
- L'ancienne API mp.solutions.face_detection n'existe plus dans MediaPipe 1.x.
- Le détecteur Tasks a besoin d'un fichier modèle .tflite (BlazeFace courte portée) à embarquer dans l'image.
- Une position x par plan (médiane du visage retenu), bornée à [0, largeur − cw], valeur paire.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = "reframe.json"


def run(ctx: JobContext) -> None:
    raise NotImplementedError("Étape 6 — Recadrage 9:16 n'est pas encore implémentée")
