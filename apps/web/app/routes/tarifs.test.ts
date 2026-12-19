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

type Profil = { id: string; email: string; plan: string; stripe_customer_id: string | null };

/**
 * Supabase et Stripe simulés à la frontière HTTP : l'action tourne pour de vrai,
 * avec les vraies bibliothèques, contre ces deux faux serveurs.
 */
function serveurs({ connecte }: { connecte: boolean }) {
  const monde = {
    profil: { id: UTILISATEUR.id, email: UTILISATEUR.email, plan: "free", stripe_customer_id: null } as Profil,
    /** Corps des sessions Checkout créées, tels que Stripe les a reçus. */
    sessionsCheckout: [] as URLSearchParams[],
    fetch: vi.fn(async (entree: RequestInfo | URL, init?: RequestInit) => {
      const requete = new Request(entree, init);
      const url = new URL(requete.url);
      const route = `${requete.method} ${url.pathname}`;

      if (url.origin === ENV.SUPABASE_URL) {
        if (route === "GET /auth/v1/user") {
          return connecte
            ? Response.json(UTILISATEUR)
            : Response.json({ code: 401, msg: "invalid JWT" }, { status: 401 });
        }
        if (route === "GET /rest/v1/profiles") {
          const objet = requete.headers.get("Accept") === "application/vnd.pgrst.object+json";
          return Response.json(objet ? monde.profil : [monde.profil]);
        }
      }

      if (url.origin === "https://api.stripe.com" && route === "POST /v1/checkout/sessions") {
        monde.sessionsCheckout.push(new URLSearchParams(await requete.text()));
        const id = `cs_test_${monde.sessionsCheckout.length}`;
        return Response.json({ id, object: "checkout.session", url: `https://checkout.stripe.com/c/pay/${id}` });
      }

      return new Response(`${route} non simulé`, { status: 404 });
    }),
  };
  return monde;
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
    beforeEach(() => vi.stubGlobal("fetch", serveurs({ connecte: false }).fetch));

    it("renvoie vers /connexion, qui ramènera sur /tarifs", async () => {
      const reponse = await choisir("pro");

      expect(reponse.status).toBe(302);
      const cible = new URL(reponse.headers.get("Location") ?? "", "http://localhost:5173");
      expect(cible.pathname).toBe("/connexion");
      expect(cible.searchParams.get("retour")).toBe("/tarifs");
    });
  });

  describe("utilisateur connecté", () => {
    let monde: ReturnType<typeof serveurs>;
    let cookie: string;
    beforeEach(async () => {
      monde = serveurs({ connecte: true });
      vi.stubGlobal("fetch", monde.fetch);
      // setSession vérifie le jeton auprès de /auth/v1/user : le faux serveur doit déjà répondre.
      cookie = await cookiesConnecte(ENV);
    });

    const appelsStripe = () =>
      monde.fetch.mock.calls.filter(([entree, init]) => new Request(entree, init).url.startsWith("https://api.stripe.com"));

    it("refuse un plan inconnu sans rien demander à Stripe", async () => {
      const reponse = await choisir("platine", cookie);

      expect(reponse.status).toBe(400);
      expect(await reponse.json()).toEqual({ erreur: "Ce plan n'existe pas." });
      expect(appelsStripe()).toHaveLength(0);
    });

    it("ouvre une session Checkout d'abonnement au prix du plan, qui revient sur le tableau de bord", async () => {
      monde.profil.stripe_customer_id = "cus_existant";

      const reponse = await choisir("pro", cookie);

      expect(reponse.status).toBe(302);
      expect(reponse.headers.get("Location")).toBe("https://checkout.stripe.com/c/pay/cs_test_1");
      const [session] = monde.sessionsCheckout;
      expect(session.get("mode")).toBe("subscription");
      expect(session.get("customer")).toBe("cus_existant");
      expect(session.get("line_items[0][price]")).toBe("price_pro");
      expect(session.get("line_items[0][quantity]")).toBe("1");
      expect(session.get("success_url")).toBe("http://localhost:5173/app/tableau-de-bord?checkout=ok");
      expect(session.get("cancel_url")).toBe("http://localhost:5173/tarifs");
    });
  });
});
