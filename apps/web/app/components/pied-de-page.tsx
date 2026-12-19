import { Link } from "react-router";

import { BasculeTheme } from "~/components/bascule-theme";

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
          className="self-start rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          {/* Le nom passe en clair sur fond sombre ; le symbole garde son carré vert. */}
          <img
            src="/logo/vertika-logo-fond-clair.svg"
            alt="Vertika"
            width={90}
            height={24}
            className="h-6 w-auto dark:hidden"
          />
          <img
            src="/logo/vertika-logo-fond-sombre.svg"
            alt="Vertika"
            width={90}
            height={24}
            className="hidden h-6 w-auto dark:block"
          />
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
          <BasculeTheme />
        </nav>
      </div>
    </footer>
  );
}
