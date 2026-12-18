/**
 * 1 crédit = 1 minute de vidéo source, arrondie à la minute supérieure.
 * Même règle que la fonction SQL public.create_job : les deux doivent rester alignées.
 */
export const SECONDS_PER_CREDIT = 60;

export function creditsForDuration(durationS: number): number {
  if (!Number.isFinite(durationS) || durationS <= 0) {
    throw new RangeError(`Durée invalide : ${durationS}`);
  }
  return Math.max(1, Math.ceil(durationS / SECONDS_PER_CREDIT));
}
