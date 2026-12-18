import { env } from "cloudflare:workers";

/** Vérification rapide que le Worker répond et lit sa configuration. */
export function loader() {
  return Response.json({
    ok: true,
    service: "vertika-web",
    s3Bucket: env.S3_BUCKET,
  });
}
