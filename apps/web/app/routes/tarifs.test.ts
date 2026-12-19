import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { cookiesConnecte, UTILISATEUR } from "~/test/session-supabase";

const ENV = vi.hoisted(() => ({
  SUPABASE_URL: "http://127.0.0.1:54321",
  SUPABASE_ANON_KEY: "cle-anon",
  SUPABASE_SERVICE_ROLE_KEY: "cle-service",
  STRIPE_SECRET_KEY: "sk_test_factice",
  STRIPE_PRICE_STARTER: "price_starter",
  STRIPE_PRICE_PRO: "price_pro",
  STRIPE_PRICE_BUSINESS: "price_business",
}));
vi.mock("cloudflare:workers", () => ({ env: ENV }));

import { action } from "./tarifs";

/**
 * Supabase et Stripe simulés à la frontière HTTP : l'action tourne pour de vrai,
 * avec les vraies bibliothèques, contre ces deux faux serveurs.
 */
function serveurs({ connecte }: { connecte: boolean }) {
  return vi.fn(async (entree: RequestInfo | URL, init?: RequestInit) => {
    const requete = new Request(entree, init);
    const url = new URL(requete.url);

    if (url.origin === ENV.SUPABASE_URL && url.pathname === "/auth/v1/user") {
      return connecte
        ? Response.json(UTILISATEUR)
        : Response.json({ code: 401, msg: "invalid JWT" }, { status: 401 });
    }
    return new Response(`${requete.method} ${url} non simulé`, { status: 404 });
  });
}

async function choisir(plan: string, cookie?: string): Promise<Response> {
  const headers = new Headers(cookie ? { Cookie: cookie } : {});
  const request = new Request("http://localhost:5173/tarifs", {
    method: "POST",
    headers,
    body: new URLSearchParams({ plan }),
  });
  // Les redirections sont levées, les réponses renvoyées : les deux sont des réponses HTTP.
  try {
    const resultat = await action({ request } as Parameters<typeof action>[0]);
    return resultat instanceof Response ? resultat : Response.json(resultat.data, resultat.init ?? {});
  } catch (lancee) {
    if (lancee instanceof Response) return lancee;
    throw lancee;
  }
}

describe("action « Choisir ce plan » de /tarifs", () => {
  afterEach(() => vi.unstubAllGlobals());

  describe("visiteur non connecté", () => {
    beforeEach(() => vi.stubGlobal("fetch", serveurs({ connecte: false })));

    it("renvoie vers /connexion, qui ramènera sur /tarifs", async () => {
      const reponse = await choisir("pro");

      expect(reponse.status).toBe(302);
      const cible = new URL(reponse.headers.get("Location") ?? "", "http://localhost:5173");
      expect(cible.pathname).toBe("/connexion");
      expect(cible.searchParams.get("retour")).toBe("/tarifs");
    });
  });

  describe("utilisateur connecté", () => {
    let fetch: ReturnType<typeof serveurs>;
    let cookie: string;
    beforeEach(async () => {
      fetch = serveurs({ connecte: true });
      vi.stubGlobal("fetch", fetch);
      // setSession vérifie le jeton auprès de /auth/v1/user : le faux serveur doit déjà répondre.
      cookie = await cookiesConnecte(ENV);
    });

    const appelsStripe = () =>
      fetch.mock.calls.filter(([entree, init]) => new Request(entree, init).url.startsWith("https://api.stripe.com"));

    it("refuse un plan inconnu sans rien demander à Stripe", async () => {
      const reponse = await choisir("platine", cookie);

      expect(reponse.status).toBe(400);
      expect(await reponse.json()).toEqual({ erreur: "Ce plan n'existe pas." });
      expect(appelsStripe()).toHaveLength(0);
    });
  });
});
