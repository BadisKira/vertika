import type { Route } from "./+types/bibliotheque";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Bibliothèque — Vertika" }];
}

export default function Bibliotheque() {
  return (
    <>
      <h1 className="font-etroit text-5xl font-extrabold leading-[0.9] sm:text-6xl">Bibliothèque</h1>
      <p className="mt-4 text-lg text-muted-foreground">Vos clips apparaîtront ici une fois la première vidéo traitée.</p>
    </>
  );
}
