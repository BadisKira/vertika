import { redirect } from "react-router";
import { z } from "zod";

import type { Route } from "./+types/theme";
import { cheminInterne } from "~/lib/chemin";
import { CHAMP_THEME, cookieTheme, THEMES } from "~/lib/theme";

const Envoi = z.object({
  [CHAMP_THEME]: z.enum(THEMES),
  // Page à retrouver, envoyée seulement sans JavaScript (voir BasculeTheme).
  retour: z.string().optional(),
});

/** Enregistre le thème choisi par la bascule du pied de page. */
export async function action({ request }: Route.ActionArgs) {
  const envoi = Envoi.safeParse(Object.fromEntries(await request.formData()));
  if (!envoi.success) {
    return Response.json({ erreur: "Thème inconnu." }, { status: 400 });
  }
  const { theme, retour } = envoi.data;
  const headers = { "Set-Cookie": cookieTheme(theme) };
  if (retour !== undefined) return redirect(cheminInterne(retour), { headers });
  return Response.json({ theme }, { headers });
}
