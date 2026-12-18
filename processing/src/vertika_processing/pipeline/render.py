"""Étape 7 — Rendu — à implémenter.

- Commande ffmpeg du document : -ss avant -i, crop, scale 1080:1920, ass=…:fontsdir, loudnorm I=-14.
- Police : assets/fonts/Montserrat-Variable.ttf (variable VERTIKA_FONTS_DIR).
- Un clip en échec n'empêche pas les autres : le noter dans render.json.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from . import JobContext

OUTPUT = "render.json"


def run(ctx: JobContext) -> None:
    raise NotImplementedError("Étape 7 — Rendu n'est pas encore implémentée")
