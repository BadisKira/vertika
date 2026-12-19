import type { Route } from "./+types/tableau-de-bord";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Tableau de bord — Vertika" }];
}

export default function TableauDeBord() {
  return (
    <>
      <h1 className="font-etroit text-5xl font-extrabold leading-[0.9] sm:text-6xl">Tableau de bord</h1>
      <p className="mt-4 text-lg text-muted-foreground">Votre consommation de crédits apparaîtra ici.</p>
    </>
  );
}
