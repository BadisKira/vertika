# syntax=docker/dockerfile:1
#
# Image des workers Python de Vertika.
# Contexte de build : la racine du dépôt (pour copier assets/fonts).
#
#   docker build -f processing/Dockerfile --target dev .    → développement (docker compose)
#   docker build -f processing/Dockerfile .                 → production (étape « prod »)
#
# Modal construit la DERNIÈRE étape de ce fichier : « prod » doit rester en bas.

# --- Base commune : Python 3.12 + ffmpeg de Debian 13 (trixie) ---------------
FROM python:3.12-slim-trixie AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    VERTIKA_FONTS_DIR=/app/assets/fonts \
    WORK_DIR=/tmp/vertika

# libgl1 et libglib2.0-0t64 : requis par opencv-contrib-python, que MediaPipe installe.
# libportaudio2 : requis à l'import par sounddevice, autre dépendance de MediaPipe.
RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      ffmpeg ca-certificates libgl1 libglib2.0-0t64 libportaudio2 \
 && rm -rf /var/lib/apt/lists/* \
 && ffmpeg -hide_banner -version | head -n 1

WORKDIR /app
COPY assets/fonts ./assets/fonts

# Dépendances installées avant le code : un changement de code ne réinstalle rien.
COPY processing/pyproject.toml ./
RUN mkdir -p src/vertika_processing \
 && touch src/vertika_processing/__init__.py

# --- Développement : code monté par docker compose, rechargé sans rebuild -----
FROM base AS dev
RUN pip install -e ".[vision,dev]"
COPY processing/src ./src
COPY processing/tests ./tests
CMD ["python", "-m", "vertika_processing.worker"]

# --- Production (Modal) ------------------------------------------------------
FROM base AS prod
RUN pip install ".[vision,modal]" && pip uninstall -y vertika-processing
COPY processing/src ./src
RUN pip install --no-deps . \
 && useradd --create-home --uid 10001 vertika
USER vertika
CMD ["python", "-m", "vertika_processing.worker"]
