import { env } from "cloudflare:workers";
import { data, Form, Link, NavLink, Outlet } from "react-router";

import { requireUser } from "~/lib/supabase.server";
import type { Route } from "./+types/layout";

const MENU = [
  { to: "/app", texte: "Nouveau projet", end: true },
  { to: "/app/bibliotheque", texte: "Bibliothèque", end: false },
  { to: "/app/tableau-de-bord", texte: "Tableau de bord", end: false },
] as const;

/** Espace connecté : toute page sous /app passe par ici, sans session on part vers /connexion. */
export async function loader({ request }: Route.LoaderArgs) {
  const { user, supabase, headers } = await requireUser(request, env);
  // Vue protégée par la RLS : le client de l'utilisateur ne lit que son propre solde.
  const { data: solde } = await supabase.from("credit_balance").select("balance").maybeSingle();
  return data({ email: user.email ?? "", credits: solde?.balance ?? 0 }, { headers });
}

const formatNombre = new Intl.NumberFormat("fr-FR");

export default function EspaceConnecte({ loaderData }: Route.ComponentProps) {
  const { email, credits } = loaderData;

  return (
    <>
      <header className="bg-tapis text-papier">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-4 sm:px-8">
          <Link
            to="/app"
            className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
          >
            <img
              src="/logo/vertika-logo-fond-vert.svg"
              alt="Vertika"
              width={105}
              height={28}
              className="h-7 w-auto"
            />
          </Link>

          <nav aria-label="Espace connecté" className="order-last -mx-1 w-full overflow-x-auto sm:order-none sm:w-auto">
            <ul className="flex gap-1">
              {MENU.map((lien) => (
                <li key={lien.to}>
                  <NavLink
                    to={lien.to}
                    end={lien.end}
                    className={({ isActive }) =>
                      `block whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jaune ${
                        isActive ? "bg-papier/12 text-papier" : "text-papier/75 hover:text-papier"
                      }`
                    }
                  >
                    {lien.texte}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-4 text-sm">
            <p>
              <span className="font-semibold tabular-nums text-jaune">{formatNombre.format(credits)}</span>{" "}
              <span className="text-papier/75">{credits > 1 ? "crédits" : "crédit"}</span>
            </p>
            <span className="hidden max-w-[16ch] truncate text-papier/75 md:inline" title={email}>
              {email}
            </span>
            <Form method="post" action="/deconnexion">
              <button
                type="submit"
                className="rounded-sm text-papier/85 underline-offset-4 hover:text-papier hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
              >
                Se déconnecter
              </button>
            </Form>
          </div>
        </div>
      </header>

      <main className="mx-auto min-h-[60vh] max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <Outlet />
      </main>
    </>
  );
}
