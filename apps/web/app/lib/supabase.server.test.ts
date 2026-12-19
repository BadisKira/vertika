import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cookiesConnecte, UTILISATEUR } from "~/test/session-supabase";
import { requireUser } from "./supabase.server";

const ENV = { SUPABASE_URL: "http://127.0.0.1:54321", SUPABASE_ANON_KEY: "cle-anon" };

/** Supabase Auth simulé : seule la frontière HTTP est remplacée. */
function serveurAuth(utilisateurValide: boolean) {
  return vi.fn(async (entree: RequestInfo | URL) => {
    const url = String(entree instanceof Request ? entree.url : entree);
    if (url.endsWith("/auth/v1/user") && utilisateurValide) return Response.json(UTILISATEUR);
    return Response.json({ code: 401, msg: "invalid JWT" }, { status: 401 });
  });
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
    const cookie = await cookiesConnecte(ENV);

    const { user } = await requireUser(requete("/app", cookie), ENV);

    expect(user.id).toBe(UTILISATEUR.id);
    expect(user.email).toBe(UTILISATEUR.email);
  });

  it("avec une session refusée par Supabase, renvoie vers /connexion", async () => {
    const cookie = await cookiesConnecte(ENV);
    vi.stubGlobal("fetch", serveurAuth(false));

    const reponse = await redirection(requireUser(requete("/app", cookie), ENV));

    expect(new URL(reponse.headers.get("Location") ?? "", "http://x").pathname).toBe("/connexion");
  });
});
