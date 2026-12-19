/**
 * Stripe côté serveur. Le SDK passe par son client fetch : celui de workerd en production,
 * celui de Node dans les tests. La clé secrète ne quitte jamais le Worker.
 */
import Stripe from "stripe";

import type { PlanPayantConfig } from "~/lib/plans";
import type { creerSupabaseAdmin } from "~/lib/supabase.server";

/** Le sous-ensemble de `env` utile ici. */
export type ConfigStripe = { STRIPE_SECRET_KEY: string };

export function creerStripe(env: ConfigStripe): Stripe {
  return new Stripe(env.STRIPE_SECRET_KEY, {
    httpClient: Stripe.createFetchHttpClient(),
    // 80 s par défaut : trop long pour une page qui attend la réponse.
    timeout: 10_000,
  });
}

export type PrixAffiche = { montant: string; periode: "mois" | "an" | null };

function formaterPrix(prix: Stripe.Price): PrixAffiche | null {
  if (prix.unit_amount == null) return null;
  // Stripe compte dans la plus petite unité de la devise : des centimes pour l'euro.
  const montant = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: prix.currency,
    minimumFractionDigits: prix.unit_amount % 100 === 0 ? 0 : 2,
  }).format(prix.unit_amount / 100);
  const intervalle = prix.recurring?.interval;
  return { montant, periode: intervalle === "month" ? "mois" : intervalle === "year" ? "an" : null };
}

/**
 * Prix tels que Stripe les facturera, dans l'ordre des identifiants. Un prix illisible
 * (Stripe injoignable, identifiant inconnu) donne null : la page s'affiche quand même.
 */
export async function lirePrix(stripe: Stripe, priceIds: string[]): Promise<(PrixAffiche | null)[]> {
  const resultats = await Promise.allSettled(priceIds.map((id) => stripe.prices.retrieve(id)));
  return resultats.map((resultat, i) => {
    if (resultat.status === "fulfilled") return formaterPrix(resultat.value);
    console.error(`[stripe] prix ${priceIds[i]} illisible`, resultat.reason);
    return null;
  });
}

/**
 * Client Stripe du profil, créé au premier passage en caisse puis enregistré sur le profil
 * (avec la clé service_role : la RLS interdit cette écriture à l'utilisateur).
 */
export async function clientStripeDuProfil(
  stripe: Stripe,
  admin: ReturnType<typeof creerSupabaseAdmin>,
  { utilisateur, enregistre }: { utilisateur: { id: string; email?: string }; enregistre: string | null },
): Promise<string> {
  if (enregistre) return enregistre;
  // Deux clics simultanés lisent tous deux un profil sans client : avec la même clé
  // d'idempotence, Stripe rend le même client aux deux (pendant 24 h).
  const client = await stripe.customers.create(
    { email: utilisateur.email, metadata: { user_id: utilisateur.id } },
    { idempotencyKey: `client-stripe-${utilisateur.id}` },
  );
  // N'écrit que sur un profil encore sans client : celui déjà enregistré porte peut-être un abonnement.
  const { data: ecrits, error } = await admin
    .from("profiles")
    .update({ stripe_customer_id: client.id })
    .eq("id", utilisateur.id)
    .is("stripe_customer_id", null)
    .select("stripe_customer_id");
  if (error) throw error;
  if (ecrits.length > 0) return client.id;

  const { data: profil, error: erreurLecture } = await admin
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", utilisateur.id)
    .single();
  if (erreurLecture) throw erreurLecture;
  return profil.stripe_customer_id;
}

/**
 * Session Checkout d'abonnement pour un client Stripe existant. Renvoie l'adresse de la page
 * de paiement. Après paiement, retour sur le tableau de bord ; les crédits arrivent par le
 * webhook (VTK-006), pas par ce retour.
 */
export async function creerSessionCheckout(
  stripe: Stripe,
  { client, plan, utilisateurId, origine }: { client: string; plan: PlanPayantConfig; utilisateurId: string; origine: string },
): Promise<string> {
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: client,
    client_reference_id: utilisateurId,
    line_items: [{ price: plan.priceId, quantity: 1 }],
    // Les abonnés gardent leur price_id quand STRIPE_PRICE_* change : le webhook (VTK-006)
    // retrouve le plan, et donc ses crédits, par cette métadonnée.
    subscription_data: { metadata: { plan: plan.id } },
    success_url: `${origine}/app/tableau-de-bord?checkout=ok`,
    cancel_url: `${origine}/tarifs`,
    locale: "fr",
  });
  if (!session.url) throw new Error(`Session Checkout ${session.id} sans adresse de paiement`);
  return session.url;
}
