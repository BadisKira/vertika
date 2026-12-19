import { Link } from "react-router";

const LIEN =
  "rounded-sm text-sm font-medium text-papier/85 underline-offset-4 hover:text-papier hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune";

/** Barre du haut, posée sur le tapis vert (accueil, tarifs, pages légales, connexion). */
export function EnTete({ lienConnexion = true }: { lienConnexion?: boolean }) {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
      <Link
        to="/"
        className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
      >
        <img
          src="/logo/vertika-logo-fond-vert.svg"
          alt="Vertika"
          width={120}
          height={32}
          className="h-8 w-auto"
        />
      </Link>
      <nav aria-label="Site" className="flex items-center gap-6">
        <Link to="/tarifs" className={LIEN}>
          Tarifs
        </Link>
        {lienConnexion && (
          <Link to="/connexion" className={LIEN}>
            Se connecter
          </Link>
        )}
      </nav>
    </header>
  );
}
