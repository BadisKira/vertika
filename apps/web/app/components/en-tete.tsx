import { Link } from "react-router";

/** Barre du haut, posée sur le tapis vert (accueil, pages légales, connexion). */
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
      {lienConnexion && (
      <Link
        to="/connexion"
        className="rounded-sm text-sm font-medium text-papier/85 underline-offset-4 hover:text-papier hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
      >
        Se connecter
      </Link>
      )}
    </header>
  );
}
