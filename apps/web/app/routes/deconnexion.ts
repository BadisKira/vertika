import { env } from "cloudflare:workers";
import { redirect } from "react-router";

import { creerSupabase } from "~/lib/supabase.server";
import type { Route } from "./+types/deconnexion";

/** Ferme la session de ce navigateur et efface ses cookies. */
export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = creerSupabase(request, env);
  await supabase.auth.signOut({ scope: "local" });
  throw redirect("/", { headers });
}

/** Se déconnecter passe par un formulaire (POST) : une simple visite ne déconnecte pas. */
export function loader() {
  throw redirect("/");
}
