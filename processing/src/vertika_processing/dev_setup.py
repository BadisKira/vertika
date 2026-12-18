"""Prépare le stockage local (SeaweedFS) : crée le bucket et sa règle CORS.

Lancé automatiquement par docker compose (service s3-setup).
Sans la règle CORS, le navigateur refuse l'envoi direct par URL signée.
"""

from __future__ import annotations

import logging
import sys
import time

from botocore.exceptions import BotoCoreError, ClientError

from . import storage
from .config import Settings

log = logging.getLogger("vertika.dev_setup")


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    settings = Settings.from_env()
    s3 = storage.make_client(settings)

    for _ in range(60):
        try:
            s3.list_buckets()
            break
        except (BotoCoreError, ClientError):  # le serveur S3 démarre
            time.sleep(1)
    else:
        log.error("S3 injoignable sur %s", settings.s3_endpoint)
        return 1

    try:
        s3.create_bucket(Bucket=settings.s3_bucket)
        log.info("bucket %s créé", settings.s3_bucket)
    except ClientError as exc:
        if exc.response.get("Error", {}).get("Code") not in (
            "BucketAlreadyOwnedByYou",
            "BucketAlreadyExists",
        ):
            raise
        log.info("bucket %s déjà présent", settings.s3_bucket)

    s3.put_bucket_cors(
        Bucket=settings.s3_bucket,
        CORSConfiguration={
            "CORSRules": [
                {
                    "AllowedOrigins": settings.cors_allowed_origins,
                    "AllowedMethods": ["GET", "PUT", "HEAD"],
                    "AllowedHeaders": ["*"],
                    "ExposeHeaders": ["ETag"],
                    "MaxAgeSeconds": 3000,
                }
            ]
        },
    )
    log.info("CORS autorisé pour %s", ", ".join(settings.cors_allowed_origins))
    return 0


if __name__ == "__main__":
    sys.exit(main())
