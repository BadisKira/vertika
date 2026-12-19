import type { Route } from "./+types/nouveau-projet";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Nouveau projet — Vertika" }];
}

export default function NouveauProjet() {
  return (
    <>
      <h1 className="font-etroit text-5xl font-extrabold leading-[0.9] sm:text-6xl">Nouveau projet</h1>
      <p className="mt-4 text-lg text-muted-foreground">L'envoi d'une vidéo arrive bientôt ici.</p>
    </>
  );
}
