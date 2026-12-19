import { env } from "cloudflare:workers";
import type { Session } from "@supabase/supabase-js";
import { redirect } from "react-router";

import { cheminInterne } from "~/lib/chemin";
import { creerSupabase, urlConnexion } from "~/lib/supabase.server";
import type { Route } from "./+types/auth.callback";

/**
 * Retour de Google et des liens magiques : échange le code PKCE contre une session,
 * puis ramène sur la page demandée. Le vérificateur PKCE est le cookie posé par
 * /connexion : un lien ouvert dans un autre navigateur échoue donc ici.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const retour = cheminInterne(url.searchParams.get("retour"), "/app");
  // `via` est posé par /connexion dans l'adresse de retour : il choisit le message d'échec.
  const via = url.searchParams.get("via") === "google" ? "google" : "lien";
  const code = url.searchParams.get("code");

  if (!code) throw redirect(urlConnexion(retour, via));

  const { supabase, headers } = creerSupabase(request, env);
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw redirect(urlConnexion(retour, via), { headers });

  if (import.meta.env.DEV) afficherAuthentification(data.session);
  throw redirect(retour, { headers });
}

/** Jeton remplacé par sa longueur : la console ne doit pas permettre de rejouer une session. */
function masquer(jeton: string | null | undefined): string | null {
  return jeton ? `[masqué, ${jeton.length} caractères]` : null;
}

/** Revendications du jeton d'accès (charge utile du JWT, sans la signature). */
function revendications(jeton: string): unknown {
  const charge = jeton.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/") ?? "";
  try {
    // TextDecoder : garde les accents d'un nom Google (atob seul rend des octets).
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(charge), (c) => c.charCodeAt(0))));
  } catch {
    return null;
  }
}

/**
 * Développement seulement : tout ce que Supabase Auth renvoie à la connexion, dans le
 * terminal de `make web`. Jamais en production (données personnelles dans les journaux).
 */
function afficherAuthentification(session: Session) {
  const { user } = session;
  console.log(
    "[auth] connexion réussie\n" +
      JSON.stringify(
        {
          utilisateur: user,
          session: {
            expires_at: session.expires_at,
            expires_in: session.expires_in,
            token_type: session.token_type,
            access_token: masquer(session.access_token),
            refresh_token: masquer(session.refresh_token),
            provider_token: masquer(session.provider_token),
            provider_refresh_token: masquer(session.provider_refresh_token),
          },
          revendications_du_jeton: revendications(session.access_token),
        },
        null,
        2,
      ),
  );
}
