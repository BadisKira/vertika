/**
 * URL signées pour le stockage S3 : Cloudflare R2 en production, SeaweedFS en local.
 * Le navigateur envoie et télécharge les vidéos directement, sans passer par le Worker.
 */
import { AwsClient } from "aws4fetch";

export interface S3Config {
  endpoint: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/** URL d'un objet, en adressage par chemin (requis par SeaweedFS, accepté par R2). */
export function objectUrl(config: S3Config, key: string): URL {
  const path = key.split("/").map(encodeURIComponent).join("/");
  return new URL(`${config.endpoint.replace(/\/+$/, "")}/${config.bucket}/${path}`);
}

export async function presign(
  config: S3Config,
  method: "GET" | "PUT",
  key: string,
  expiresInS: number,
): Promise<string> {
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: config.region,
  });
  const url = objectUrl(config, key);
  url.searchParams.set("X-Amz-Expires", String(expiresInS));
  const signed = await client.sign(new Request(url, { method }), { aws: { signQuery: true } });
  return signed.url;
}

/** Durées du document d'architecture : 1 h pour l'envoi, 15 min pour le téléchargement. */
export const UPLOAD_URL_TTL_S = 60 * 60;
export const DOWNLOAD_URL_TTL_S = 15 * 60;
