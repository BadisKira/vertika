/**
 * Limites de la source et des clips, lues dans les variables du Worker ("vars" de wrangler.jsonc).
 * Mêmes noms et mêmes défauts que le worker Python (processing/.../config.py, LIMIT_DEFAULTS) :
 * limits.test.ts vérifie que les deux restent égaux.
 */
export const LIMIT_NAMES = [
  "MAX_SOURCE_SECONDS",
  "MIN_SOURCE_SECONDS",
  "MAX_UPLOAD_BYTES",
  "MAX_CLIPS_PER_JOB",
] as const;

export type LimitName = (typeof LIMIT_NAMES)[number];

export type Limits = {
  maxSourceSeconds: number;
  minSourceSeconds: number;
  maxUploadBytes: number;
  maxClipsPerJob: number;
};

/** Codes d'erreur identiques à ceux du worker (PermanentError). */
export type SourceDurationError = "source_too_long" | "source_too_short";

function readLimit(env: Partial<Record<LimitName, unknown>>, name: LimitName): number {
  const raw = env[name];
  const value = typeof raw === "number" ? raw : Number(String(raw ?? "").trim());
  if (raw === undefined || raw === "" || !Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} doit être un entier strictement positif, reçu ${JSON.stringify(raw)}`);
  }
  return value;
}

/** Lit et valide les limites ; lève une erreur si une variable manque ou est invalide. */
export function getLimits(env: Partial<Record<LimitName, unknown>>): Limits {
  const limits: Limits = {
    maxSourceSeconds: readLimit(env, "MAX_SOURCE_SECONDS"),
    minSourceSeconds: readLimit(env, "MIN_SOURCE_SECONDS"),
    maxUploadBytes: readLimit(env, "MAX_UPLOAD_BYTES"),
    maxClipsPerJob: readLimit(env, "MAX_CLIPS_PER_JOB"),
  };
  if (limits.minSourceSeconds > limits.maxSourceSeconds) {
    throw new Error("MIN_SOURCE_SECONDS doit être inférieur ou égal à MAX_SOURCE_SECONDS");
  }
  return limits;
}

/** Même règle que media.validate_source côté worker : bornes incluses. */
export function checkSourceDuration(durationS: number, limits: Limits): SourceDurationError | null {
  if (durationS > limits.maxSourceSeconds) return "source_too_long";
  if (durationS < limits.minSourceSeconds) return "source_too_short";
  return null;
}

export function isUploadSizeAllowed(bytes: number, limits: Limits): boolean {
  return Number.isFinite(bytes) && bytes > 0 && bytes <= limits.maxUploadBytes;
}
