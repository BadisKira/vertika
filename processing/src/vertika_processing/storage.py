"""Accès au stockage S3 : Cloudflare R2 en production, SeaweedFS en local.

Les deux parlent l'API S3 ; seul l'endpoint change (variable S3_ENDPOINT).
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError

from .config import Settings


def make_client(settings: Settings) -> Any:
    settings.require("s3_endpoint", "s3_access_key_id", "s3_secret_access_key")
    return boto3.client(
        "s3",
        endpoint_url=settings.s3_endpoint,
        region_name=settings.s3_region,
        aws_access_key_id=settings.s3_access_key_id,
        aws_secret_access_key=settings.s3_secret_access_key,
        # Adressage par chemin : requis par SeaweedFS, accepté par R2.
        config=Config(signature_version="s3v4", s3={"addressing_style": "path"}),
    )


# Emplacements définis au niveau 3 du document d'architecture
def job_key(job_id: str, name: str) -> str:
    return f"jobs/{job_id}/{name}"


def clip_key(user_id: str, job_id: str, rank: int, ext: str = "mp4") -> str:
    return f"clips/{user_id}/{job_id}/{rank}.{ext}"


def exists(s3: Any, bucket: str, key: str) -> bool:
    try:
        s3.head_object(Bucket=bucket, Key=key)
        return True
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") in ("404", "NoSuchKey", "NotFound"):
            return False
        raise


def download(s3: Any, bucket: str, key: str, dst: Path) -> Path:
    dst.parent.mkdir(parents=True, exist_ok=True)
    s3.download_file(bucket, key, str(dst))
    return dst


def upload(s3: Any, bucket: str, src: Path, key: str, content_type: str | None = None) -> str:
    extra = {"ContentType": content_type} if content_type else None
    s3.upload_file(str(src), bucket, key, ExtraArgs=extra)
    return key
