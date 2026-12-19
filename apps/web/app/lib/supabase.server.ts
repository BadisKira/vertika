/**
 * Supabase côté serveur : la session vit dans des cookies que le Worker lit et réécrit.
 * Le client d'une requête (`creerSupabase`, `requireUser`) utilise seulement la clé anon et
 * la RLS de la base. `creerSupabaseAdmin` (clé service_role) est réservé aux rares écritures
 * que la RLS interdit. Aucune valeur de `env` ne doit être renvoyée par un loader : la clé
 * service_role resterait sinon à un pas du navigateur.
 */
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { redirect } from "react-router";

import { cheminInterne } from "~/lib/chemin";

/** Le sous-ensemble de `env` utile ici : `creerSupabase(request, env)` reste lisible. */
export type ConfigSupabase = { SUPABASE_URL: string; SUPABASE_ANON_KEY: string };

/**
 * Client Supabase propre à une requête. Les cookies que la bibliothèque écrit (session
 * rafraîchie, vérificateur PKCE, déconnexion) s'ajoutent à `headers`, à joindre à la réponse.
 */
export function creerSupabase(request: Request, env: ConfigSupabase) {
  const headers = new Headers();
  const supabase = createServerClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () =>
        parseCookieHeader(request.headers.get("Cookie") ?? "").map(({ name, value }) => ({
          name,
          value: value ?? "",
        })),
      setAll: (cookies) => {
        for (const { name, value, options } of cookies) {
          headers.append("Set-Cookie", serializeCookieHeader(name, value, options));
        }
      },
    },
  });
  return { supabase, headers };
}

export type ConfigSupabaseAdmin = { SUPABASE_URL: string; SUPABASE_SERVICE_ROLE_KEY: string };

/**
 * Client avec la clé service_role : il passe outre la RLS. Réservé aux écritures que la RLS
 * interdit aux utilisateurs (stripe_customer_id du profil, par exemple), toujours filtrées
 * à la main sur l'utilisateur concerné. Jamais de session ni de cookie.
 */
export function creerSupabaseAdmin(env: ConfigSupabaseAdmin) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** Moyens de connexion, et donc motifs d'échec affichés par /connexion. */
export const ERREURS_CONNEXION = ["lien", "google"] as const;
export type ErreurConnexion = (typeof ERREURS_CONNEXION)[number];

export function estErreurConnexion(valeur: unknown): valeur is ErreurConnexion {
  return ERREURS_CONNEXION.includes(valeur as ErreurConnexion);
}

/** Adresse de la page de connexion qui ramènera ensuite sur `retour`. */
export function urlConnexion(retour: string, erreur?: ErreurConnexion): string {
  const params = new URLSearchParams({ retour: cheminInterne(retour, "/app") });
  if (erreur) params.set("erreur", erreur);
  return `/connexion?${params}`;
}

/**
 * Utilisateur connecté, vérifié auprès de Supabase Auth (pas seulement lu dans le cookie).
 * Sans session valide, redirige vers /connexion en retenant la page demandée.
 *
 * Chaque loader de l'espace connecté qui lit des données doit l'appeler lui-même :
 * les loaders d'une page tournent en parallèle de celui de la mise en page.
 */
export async function requireUser(request: Request, env: ConfigSupabase) {
  const { supabase, headers } = creerSupabase(request, env);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const url = new URL(request.url);
    throw redirect(urlConnexion(url.pathname + url.search), { headers });
  }
  return { user, supabase, headers };
}
