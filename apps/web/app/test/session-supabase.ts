/**
 * Session Supabase simulée pour les tests : un navigateur connecté, sans serveur Auth.
 * Seule la frontière HTTP est remplacée ; les cookies sont écrits par la bibliothèque elle-même.
 */
import { createServerClient } from "@supabase/ssr";

import type { ConfigSupabase } from "~/lib/supabase.server";

export const UTILISATEUR = {
  id: "0b6c1f6e-0000-4000-8000-000000000001",
  email: "ada@exemple.fr",
  aud: "authenticated",
};

/** Jeton d'accès lisible par la bibliothèque (la signature n'est vérifiée que par Supabase). */
function jeton(): string {
  const b64 = (o: object) =>
    btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: UTILISATEUR.id, exp })}.${b64({ signature: "factice" })}`;
}

/** En-tête Cookie d'un navigateur connecté en tant qu'UTILISATEUR. */
export async function cookiesConnecte(env: ConfigSupabase): Promise<string> {
  let ecrits: { name: string; value: string }[] = [];
  const client = createServerClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    cookies: { getAll: () => [], setAll: (c) => void (ecrits = c) },
  });
  const { error } = await client.auth.setSession({ access_token: jeton(), refresh_token: "r" });
  if (error) throw error;
  return ecrits.map((c) => `${c.name}=${c.value}`).join("; ");
}
