/**
 * Plans d'abonnement. Les prix vivent chez Stripe : on ne garde ici que l'identifiant du prix,
 * lu dans `env`. Changer un prix = créer le nouveau prix dans Stripe et mettre son identifiant
 * dans la variable du plan, sans toucher au code.
 */

/** Mêmes valeurs que la contrainte `profiles.plan` (migration init). */
export const PLANS_PAYANTS = ["starter", "pro", "business"] as const;
export type PlanPayant = (typeof PLANS_PAYANTS)[number];
export type Plan = "free" | PlanPayant;

/** Offre gratuite : crédits donnés une seule fois, par le déclencheur SQL `handle_new_user`. */
export const OFFRE_GRATUITE = { credits: 30 } as const;

/** Crédits accordés à chaque paiement mensuel (1 crédit = 1 minute). Provisoires : fixés à la recette. */
const CREDITS_MENSUELS: Record<PlanPayant, number> = {
  starter: 150,
  pro: 400,
  business: 1000,
};

const NOMS: Record<PlanPayant, string> = {
  starter: "Starter",
  pro: "Pro",
  business: "Business",
};

const VARIABLES_PRIX = {
  starter: "STRIPE_PRICE_STARTER",
  pro: "STRIPE_PRICE_PRO",
  business: "STRIPE_PRICE_BUSINESS",
} as const satisfies Record<PlanPayant, string>;

type VariablePrix = (typeof VARIABLES_PRIX)[PlanPayant];

export type PlanPayantConfig = {
  id: PlanPayant;
  nom: string;
  creditsMensuels: number;
  /** Identifiant du prix Stripe (`price_…`), différent en mode test et en production. */
  priceId: string;
};

function lirePriceId(env: Partial<Record<VariablePrix, unknown>>, nom: VariablePrix): string {
  const valeur = String(env[nom] ?? "").trim();
  if (!/^price_\w+$/.test(valeur)) {
    throw new Error(`${nom} doit être un identifiant de prix Stripe (price_…), reçu ${JSON.stringify(env[nom])}`);
  }
  return valeur;
}

/** Plans payants dans l'ordre d'affichage ; lève une erreur si une variable manque ou est invalide. */
export function lirePlans(env: Partial<Record<VariablePrix, unknown>>): PlanPayantConfig[] {
  return PLANS_PAYANTS.map((id) => ({
    id,
    nom: NOMS[id],
    creditsMensuels: CREDITS_MENSUELS[id],
    priceId: lirePriceId(env, VARIABLES_PRIX[id]),
  }));
}
