import { env } from "cloudflare:workers";
import type { ReactNode } from "react";
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { z } from "zod";

import { EnTete } from "~/components/en-tete";
import { Button } from "~/components/ui/button";
import { lirePlans, OFFRE_GRATUITE, PLANS_PAYANTS } from "~/lib/plans";
import { clientStripeDuProfil, creerSessionCheckout, creerStripe, lirePrix } from "~/lib/stripe.server";
import { creerSupabaseAdmin, requireUser } from "~/lib/supabase.server";
import type { Route } from "./+types/tarifs";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Tarifs — Vertika" },
    {
      name: "description",
      content: `Essayez Vertika avec ${OFFRE_GRATUITE.credits} minutes offertes, puis choisissez un abonnement mensuel.`,
    },
  ];
}

/** Les montants viennent de Stripe : ce qui s'affiche est ce qui sera facturé. */
export async function loader() {
  const plans = lirePlans(env);
  const prix = await lirePrix(
    creerStripe(env),
    plans.map((plan) => plan.priceId),
  );
  return {
    plans: plans.map(({ id, nom, creditsMensuels }, i) => ({ id, nom, creditsMensuels, prix: prix[i] })),
  };
}

const Choix = z.object({ plan: z.enum(PLANS_PAYANTS) });

/** « Choisir ce plan » : il faut un compte, /connexion ramènera ensuite sur /tarifs. */
export async function action({ request }: Route.ActionArgs) {
  const { user, supabase, headers } = await requireUser(request, env);
  const choix = Choix.safeParse(Object.fromEntries(await request.formData()));
  if (!choix.success) return data({ erreur: "Ce plan n'existe pas." }, { status: 400, headers });
  const plan = lirePlans(env).find((p) => p.id === choix.data.plan);
  if (!plan) throw new Error(`Plan ${choix.data.plan} absent de lirePlans`);

  // Lecture par le client de l'utilisateur : la RLS ne lui rend que son propre profil.
  const { data: profil, error } = await supabase
    .from("profiles")
    .select("plan, stripe_customer_id")
    .eq("id", user.id)
    .single();
  if (error) throw error;
  // plan suit l'abonnement Stripe (webhook, VTK-006) : un second abonnement serait facturé en plus.
  if (profil.plan !== "free") {
    return data({ erreur: "Vous avez déjà un abonnement en cours." }, { status: 409, headers });
  }

  let url: string;
  try {
    const stripe = creerStripe(env);
    const client = await clientStripeDuProfil(stripe, creerSupabaseAdmin(env), {
      utilisateur: user,
      enregistre: profil.stripe_customer_id,
    });
    // Même hôte que la requête : le cookie de session sera bien relu au retour de Stripe.
    url = await creerSessionCheckout(stripe, {
      client,
      priceId: plan.priceId,
      utilisateurId: user.id,
      origine: new URL(request.url).origin,
    });
  } catch (erreur) {
    // Stripe injoignable ou qui refuse (prix supprimé, clé révoquée) : on reste sur /tarifs.
    console.error(`[stripe] Checkout impossible pour ${user.id}`, erreur);
    return data(
      { erreur: "Le paiement n'a pas pu démarrer. Réessayez dans quelques instants." },
      { status: 502, headers },
    );
  }
  throw redirect(url, { headers });
}

const formatNombre = new Intl.NumberFormat("fr-FR");

export default function Tarifs({ loaderData, actionData }: Route.ComponentProps) {
  const { plans } = loaderData;
  const erreur = actionData?.erreur;
  const navigation = useNavigation();
  const planEnCours = navigation.state !== "idle" ? navigation.formData?.get("plan") : null;

  return (
    <>
      <section className="tapis-grille text-papier">
        <EnTete />
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-12">
          <h1 className="font-etroit max-w-[16ch] text-[clamp(2.75rem,7vw,5.5rem)] font-extrabold leading-[0.9] tracking-[-0.01em]">
            Des minutes de vidéo chaque mois
          </h1>
          <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-papier/85">
            Un crédit correspond à une minute de vidéo, arrondie à la minute supérieure. Les crédits
            d'un mois ne se reportent pas sur le suivant.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        {erreur && (
          <p role="alert" className="mb-8 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {erreur}
          </p>
        )}

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <CartePlan
            nom="Gratuit"
            prix="0 €"
            periode={null}
            credits={`${OFFRE_GRATUITE.credits} crédits offerts, une seule fois`}
            filigrane
          >
            <Button asChild variant="outline" size="lg" className="w-full text-base">
              <Link to="/connexion">Essayer gratuitement</Link>
            </Button>
          </CartePlan>

          {plans.map((plan) => (
            <CartePlan
              key={plan.id}
              nom={plan.nom}
              prix={plan.prix?.montant ?? null}
              periode={plan.prix?.periode ?? null}
              credits={`${formatNombre.format(plan.creditsMensuels)} crédits par mois`}
              filigrane={false}
            >
              <Form method="post">
                <input type="hidden" name="plan" value={plan.id} />
                <Button type="submit" size="lg" className="w-full text-base" disabled={planEnCours != null}>
                  {planEnCours === plan.id ? "Redirection vers le paiement…" : "Choisir ce plan"}
                </Button>
              </Form>
            </CartePlan>
          ))}
        </ul>

        <p className="mt-8 text-sm text-muted-foreground">
          Paiement sécurisé par Stripe. Il faut être connecté pour s'abonner.
        </p>
      </main>
    </>
  );
}

function CartePlan({
  nom,
  prix,
  periode,
  credits,
  filigrane,
  children,
}: {
  nom: string;
  /** null quand Stripe n'a pas répondu : le plan reste affiché sans montant. */
  prix: string | null;
  periode: "mois" | "an" | null;
  credits: string;
  filigrane: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex flex-col rounded-lg border border-border bg-card p-6 text-card-foreground">
      <h2 className="text-lg font-semibold">{nom}</h2>
      <p className="mt-4 min-h-12">
        {prix ? (
          <>
            <span className="font-etroit text-5xl font-extrabold leading-none tabular-nums">{prix}</span>
            {periode && <span className="text-muted-foreground"> / {periode}</span>}
          </>
        ) : (
          <span className="text-muted-foreground">Prix indisponible pour le moment</span>
        )}
      </p>
      <ul className="mt-6 flex-1 space-y-2 text-sm leading-relaxed">
        <li>{credits}</li>
        <li className="text-muted-foreground">
          {filigrane ? "Filigrane Vertika sur les clips" : "Clips sans filigrane"}
        </li>
      </ul>
      <div className="mt-8">{children}</div>
    </li>
  );
}
