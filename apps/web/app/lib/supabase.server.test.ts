import { createServerClient } from "@supabase/ssr";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { requireUser } from "./supabase.server";

const ENV = { SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_ANON_KEY: "cle-anon" };
const UTILISATEUR = { id: "0b6c1f6e-0000-4000-8000-000000000001", email: "ada@exemple.fr", aud: "authenticated" };

/** Jeton d'accès lisible par la bibliothèque (la signature n'est vérifiée que par Supabase). */
function jeton(): string {
  const b64 = (o: object) =>
    btoa(JSON.stringify(o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: UTILISATEUR.id, exp })}.${b64({ signature: "factice" })}`;
}

/** Supabase Auth simulé : seule la frontière HTTP est remplacée. */
function serveurAuth(utilisateurValide: boolean) {
  return vi.fn(async (entree: RequestInfo | URL) => {
    const url = String(entree instanceof Request ? entree.url : entree);
    if (url.endsWith("/auth/v1/user") && utilisateurValide) return Response.json(UTILISATEUR);
    return Response.json({ code: 401, msg: "invalid JWT" }, { status: 401 });
  });
}

/** En-tête Cookie d'un navigateur connecté, écrit par la bibliothèque elle-même. */
async function cookiesConnecte(): Promise<string> {
  let ecrits: { name: string; value: string }[] = [];
  const client = createServerClient(ENV.SUPABASE_URL, ENV.SUPABASE_ANON_KEY, {
    cookies: { getAll: () => [], setAll: (c) => void (ecrits = c) },
  });
  const { error } = await client.auth.setSession({ access_token: jeton(), refresh_token: "r" });
  if (error) throw error;
  return ecrits.map((c) => `${c.name}=${c.value}`).join("; ");
}

function requete(chemin: string, cookie?: string) {
  return new Request(`http://localhost:5173${chemin}`, cookie ? { headers: { Cookie: cookie } } : {});
}

async function redirection(promesse: Promise<unknown>): Promise<Response> {
  const lancee = await promesse.then(
    () => expect.fail("requireUser aurait dû rediriger"),
    (e: unknown) => e,
  );
  expect(lancee).toBeInstanceOf(Response);
  return lancee as Response;
}

describe("requireUser", () => {
  beforeEach(() => vi.stubGlobal("fetch", serveurAuth(true)));
  afterEach(() => vi.unstubAllGlobals());

  it("sans session, renvoie vers /connexion en retenant la page demandée", async () => {
    const reponse = await redirection(requireUser(requete("/app/bibliotheque?tri=recent"), ENV));

    expect(reponse.status).toBe(302);
    const cible = new URL(reponse.headers.get("Location") ?? "", "http://localhost:5173");
    expect(cible.pathname).toBe("/connexion");
    expect(cible.searchParams.get("retour")).toBe("/app/bibliotheque?tri=recent");
  });

  it("avec une session, rend l'utilisateur connecté", async () => {
    const cookie = await cookiesConnecte();

    const { user } = await requireUser(requete("/app", cookie), ENV);

    expect(user.id).toBe(UTILISATEUR.id);
    expect(user.email).toBe(UTILISATEUR.email);
  });

  it("avec une session refusée par Supabase, renvoie vers /connexion", async () => {
    const cookie = await cookiesConnecte();
    vi.stubGlobal("fetch", serveurAuth(false));

    const reponse = await redirection(requireUser(requete("/app", cookie), ENV));

    expect(new URL(reponse.headers.get("Location") ?? "", "http://x").pathname).toBe("/connexion");
  });
});
