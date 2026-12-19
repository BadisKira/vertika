import { useSearchParams } from "react-router";

import type { Route } from "./+types/tableau-de-bord";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Tableau de bord — Vertika" }];
}

export default function TableauDeBord() {
  // Retour de Stripe Checkout (/tarifs). Les crédits arrivent par le webhook, pas par ce retour.
  const [params] = useSearchParams();
  const retourPaiement = params.get("checkout") === "ok";

  return (
    <>
      {retourPaiement && (
        <p role="status" className="mb-8 rounded-md bg-primary/10 px-4 py-3 text-sm">
          <strong className="font-semibold">Merci, votre abonnement est enregistré.</strong> Vos crédits
          s'ajoutent à votre solde dès que Stripe confirme le paiement.
        </p>
      )}
      <h1 className="font-etroit text-5xl font-extrabold leading-[0.9] sm:text-6xl">Tableau de bord</h1>
      <p className="mt-4 text-lg text-muted-foreground">Votre consommation de crédits apparaîtra ici.</p>
    </>
  );
}
