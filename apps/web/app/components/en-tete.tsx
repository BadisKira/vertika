import { Link } from "react-router";

/** Barre du haut, posée sur le tapis vert (page d'accueil et pages légales). */
export function EnTete() {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
      <Link
        to="/"
        className="font-etroit rounded-sm text-2xl font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
      >
        Vertika
      </Link>
      <Link
        to="/connexion"
        className="rounded-sm text-sm font-medium text-papier/85 underline-offset-4 hover:text-papier hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
      >
        Se connecter
      </Link>
    </header>
  );
}
