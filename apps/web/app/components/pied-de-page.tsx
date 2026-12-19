import { Link } from "react-router";

const LIENS = [
  { to: "/cgu", texte: "Conditions d'utilisation" },
  { to: "/confidentialite", texte: "Confidentialité" },
  { to: "/retrait", texte: "Signaler un contenu" },
] as const;

/** Pied de page commun à toutes les pages (rendu par root.tsx). */
export function PiedDePage() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <Link
          to="/"
          className="font-etroit self-start rounded-sm text-base font-extrabold text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          Vertika
        </Link>
        <nav aria-label="Informations légales" className="flex flex-wrap gap-x-6 gap-y-2">
          {LIENS.map((lien) => (
            <Link
              key={lien.to}
              to={lien.to}
              className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              {lien.texte}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
