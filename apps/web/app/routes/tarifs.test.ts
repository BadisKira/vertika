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
  const clientsParCle = new Map<string, string>();
  let arrivees = 0;
  let toutesArrivees = () => {};
  const barriere = () =>
    new Promise<void>((resoudre) => {
      const precedente = toutesArrivees;
      toutesArrivees = () => (precedente(), resoudre());
      if (++arrivees >= monde.creationsSimultanees) toutesArrivees();
    });

  const monde = {
    profil: { id: UTILISATEUR.id, email: UTILISATEUR.email, plan: "free", stripe_customer_id: null } as Profil,
    /** Clients créés chez Stripe. */
    clientsStripe: [] as { id: string; email: string | null; user_id: string | null }[],
    /** Nombre de créations de client que Stripe attend avant de répondre : simule deux clics simultanés. */
    creationsSimultanees: 1,
    /** Exécuté quand Stripe reçoit une création de client : simule une écriture concurrente. */
    pendantCreationClient: () => {},
    /** Stripe refuse toute requête (prix supprimé, clé révoquée…). */
    stripeRefuse: false,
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
        if (route === "PATCH /rest/v1/profiles") {
          // RLS : aucune politique d'écriture sur profiles, seule la clé service_role modifie une ligne.
          const service = requete.headers.get("Authorization") === `Bearer ${ENV.SUPABASE_SERVICE_ROLE_KEY}`;
          const concerne =
            url.searchParams.get("id") === `eq.${monde.profil.id}` &&
            (url.searchParams.get("stripe_customer_id") !== "is.null" || monde.profil.stripe_customer_id === null);
          if (!service || !concerne) return Response.json([]);
          Object.assign(monde.profil, await requete.json());
          return Response.json([monde.profil]);
        }
      }

      if (url.origin === "https://api.stripe.com" && monde.stripeRefuse) {
        return Response.json(
          { error: { type: "invalid_request_error", message: "No such price: 'price_pro'" } },
          { status: 400 },
        );
      }

      if (url.origin === "https://api.stripe.com" && route === "POST /v1/customers") {
        const corps = new URLSearchParams(await requete.text());
        await barriere();
        monde.pendantCreationClient();
        // Idempotence de Stripe : une clé déjà vue rend le client créé avec elle.
        const cle = requete.headers.get("Idempotency-Key");
        const dejaCree = cle ? clientsParCle.get(cle) : undefined;
        if (dejaCree) return Response.json({ id: dejaCree, object: "customer" });
        const client = {
          id: `cus_${monde.clientsStripe.length + 1}`,
          email: corps.get("email"),
          user_id: corps.get("metadata[user_id]"),
        };
        monde.clientsStripe.push(client);
        if (cle) clientsParCle.set(cle, client.id);
        return Response.json({ id: client.id, object: "customer", email: client.email });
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
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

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
      // Le plan suit l'abonnement : le webhook le retrouve même après un changement de prix.
      expect(session.get("subscription_data[metadata][plan]")).toBe("pro");
    });

    it("crée le client Stripe une seule fois, même après plusieurs essais", async () => {
      await choisir("starter", cookie);
      await choisir("pro", cookie);

      expect(monde.clientsStripe).toEqual([{ id: "cus_1", email: UTILISATEUR.email, user_id: UTILISATEUR.id }]);
      expect(monde.profil.stripe_customer_id).toBe("cus_1");
      expect(monde.sessionsCheckout.map((session) => session.get("customer"))).toEqual(["cus_1", "cus_1"]);
    });

    it("deux clics simultanés ne créent qu'un client Stripe", async () => {
      monde.creationsSimultanees = 2;

      await Promise.all([choisir("pro", cookie), choisir("pro", cookie)]);

      expect(monde.clientsStripe).toHaveLength(1);
      expect(monde.profil.stripe_customer_id).toBe("cus_1");
      expect(monde.sessionsCheckout.map((session) => session.get("customer"))).toEqual(["cus_1", "cus_1"]);
    });

    it("ne remplace jamais le client qu'un autre essai a enregistré entre-temps", async () => {
      monde.pendantCreationClient = () => void (monde.profil.stripe_customer_id ??= "cus_enregistre_avant");

      await choisir("pro", cookie);

      expect(monde.profil.stripe_customer_id).toBe("cus_enregistre_avant");
      expect(monde.sessionsCheckout[0].get("customer")).toBe("cus_enregistre_avant");
    });

    it("refuse un second abonnement à qui est déjà sur un plan payant", async () => {
      monde.profil.plan = "starter";
      monde.profil.stripe_customer_id = "cus_abonne";

      const reponse = await choisir("pro", cookie);

      expect(reponse.status).toBe(409);
      expect(await reponse.json()).toEqual({ erreur: "Vous avez déjà un abonnement en cours." });
      expect(appelsStripe()).toHaveLength(0);
    });

    it("affiche un message quand Stripe refuse, au lieu d'une page d'erreur", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      monde.profil.stripe_customer_id = "cus_existant";
      monde.stripeRefuse = true;

      const reponse = await choisir("pro", cookie);

      expect(reponse.status).toBe(502);
      expect(await reponse.json()).toEqual({
        erreur: "Le paiement n'a pas pu démarrer. Réessayez dans quelques instants.",
      });
    });
  });
});
