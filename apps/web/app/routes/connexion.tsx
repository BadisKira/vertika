import { env } from "cloudflare:workers";
import { data, Form, redirect, useNavigation } from "react-router";
import { z } from "zod";

import { EnTete } from "~/components/en-tete";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cheminInterne } from "~/lib/chemin";
import { creerSupabase, estErreurConnexion, type ErreurConnexion } from "~/lib/supabase.server";
import type { Route } from "./+types/connexion";

/** Crédits offerts à l'inscription : même valeur que le déclencheur SQL (migration init). */
const CREDITS_OFFERTS = 30;

const MESSAGES_ERREUR: Record<ErreurConnexion, string> = {
  lien: "Ce lien de connexion n'est plus valable. Ouvrez-le dans le navigateur où vous l'avez demandé, ou demandez-en un nouveau.",
  google: "La connexion avec Google n'a pas abouti. Réessayez, ou recevez un lien par e-mail.",
};

export function meta({}: Route.MetaArgs) {
  return [{ title: "Connexion — Vertika" }];
}

function lireRetour(valeur: FormDataEntryValue | string | null): string {
  return cheminInterne(typeof valeur === "string" ? valeur : null, "/app");
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const retour = lireRetour(url.searchParams.get("retour"));
  const { supabase, headers } = creerSupabase(request, env);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) throw redirect(retour, { headers });

  const erreur = url.searchParams.get("erreur");
  return data(
    {
      retour,
      erreur: estErreurConnexion(erreur) ? MESSAGES_ERREUR[erreur] : null,
      // Supabase local : les e-mails arrivent dans Mailpit. Projet en ligne : vraie boîte mail.
      mailpit: /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(env.SUPABASE_URL),
    },
    { headers },
  );
}

const Envoi = z.discriminatedUnion("intention", [
  z.object({ intention: z.literal("google") }),
  z.object({ intention: z.literal("lien"), email: z.email() }),
]);

export async function action({ request }: Route.ActionArgs) {
  const formulaire = await request.formData();
  const retour = lireRetour(formulaire.get("retour"));
  const envoi = Envoi.safeParse(Object.fromEntries(formulaire));
  if (!envoi.success) {
    return data({ envoyeA: null, erreur: "Saisissez une adresse e-mail valide." }, { status: 400 });
  }

  const { supabase, headers } = creerSupabase(request, env);
  // Même hôte que la requête : le cookie PKCE posé ici y sera relu par /auth/callback
  // (localhost et 127.0.0.1 ne partagent pas leurs cookies).
  const { intention } = envoi.data;
  const urlCallback = `${new URL(request.url).origin}/auth/callback?${new URLSearchParams({ retour, via: intention })}`;

  if (intention === "google") {
    const { data: oauth, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: urlCallback, skipBrowserRedirect: true },
    });
    if (error || !oauth.url) {
      return data({ envoyeA: null, erreur: MESSAGES_ERREUR.google }, { status: 502, headers });
    }
    // Les en-têtes portent le vérificateur PKCE que /auth/callback relira.
    throw redirect(oauth.url, { headers });
  }

  const { email } = envoi.data;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: urlCallback },
  });
  if (error) {
    return data(
      { envoyeA: null, erreur: "L'e-mail n'a pas pu partir. Réessayez dans une minute." },
      { status: error.status === 429 ? 429 : 502, headers },
    );
  }
  return data({ envoyeA: email, erreur: null }, { headers });
}

export default function Connexion({ loaderData, actionData }: Route.ComponentProps) {
  const { retour, mailpit } = loaderData;
  const erreur = actionData?.erreur ?? loaderData.erreur;
  const envoyeA = actionData?.envoyeA;
  const navigation = useNavigation();
  const enCours = navigation.state !== "idle" ? navigation.formData?.get("intention") : null;

  return (
    <section className="tapis-grille min-h-[calc(100svh-6rem)] text-papier">
      <EnTete lienConnexion={false} />
      <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-10 sm:px-8 sm:pt-16 lg:grid-cols-[1fr_26rem] lg:items-start lg:gap-20">
        <div>
          <h1 className="font-etroit text-[clamp(2.75rem,7vw,5.5rem)] font-extrabold leading-[0.9] tracking-[-0.01em]">
            Connectez-vous pour découper vos vidéos
          </h1>
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-papier/85">
            Pas de mot de passe. Un nouveau compte reçoit {CREDITS_OFFERTS} minutes de vidéo
            offertes.
          </p>
        </div>

        <div className="rounded-lg bg-card p-6 text-card-foreground shadow-[0_24px_60px_-30px_rgb(0_0_0/0.6)] sm:p-8">
          {envoyeA ? (
            <div role="status">
              <h2 className="text-xl font-semibold">Vérifiez votre boîte mail</h2>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                Un lien de connexion est parti vers <strong className="text-foreground">{envoyeA}</strong>.
                Ouvrez-le dans ce navigateur. Il reste valable une heure.
              </p>
              {mailpit && (
                <p className="mt-4 text-sm text-muted-foreground">
                  En local, l'e-mail arrive dans{" "}
                  <a
                    href="http://127.0.0.1:54324"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    Mailpit
                  </a>
                  .
                </p>
              )}
              <Form method="get" className="mt-6">
                <input type="hidden" name="retour" value={retour} />
                <Button type="submit" variant="outline">
                  Utiliser une autre adresse
                </Button>
              </Form>
            </div>
          ) : (
            <>
              {erreur && (
                <p role="alert" className="mb-6 rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">
                  {erreur}
                </p>
              )}

              <Form method="post">
                <input type="hidden" name="retour" value={retour} />
                <Button
                  type="submit"
                  name="intention"
                  value="google"
                  variant="outline"
                  size="lg"
                  className="w-full text-base"
                  disabled={enCours != null}
                >
                  <LogoGoogle />
                  {enCours === "google" ? "Redirection vers Google…" : "Continuer avec Google"}
                </Button>
              </Form>

              <div className="my-6 flex items-center gap-4 text-sm text-muted-foreground" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                ou
                <span className="h-px flex-1 bg-border" />
              </div>

              <Form method="post" className="grid gap-3">
                <input type="hidden" name="retour" value={retour} />
                <input type="hidden" name="intention" value="lien" />
                <Label htmlFor="email">Adresse e-mail</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="vous@exemple.fr"
                  className="h-10"
                />
                <Button type="submit" size="lg" className="w-full text-base" disabled={enCours != null}>
                  {enCours === "lien" ? "Envoi…" : "Recevoir un lien de connexion"}
                </Button>
              </Form>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** Logo « G » de Google, exigé à côté du libellé par les règles de marque de Google. */
function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-5">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  );
}
