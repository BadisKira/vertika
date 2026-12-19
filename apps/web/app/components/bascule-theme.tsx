import { MoonIcon, SunIcon } from "lucide-react";
import { useFetcher, useLocation, useRouteLoaderData } from "react-router";

import { CHAMP_THEME, estTheme, type Theme } from "~/lib/theme";

const CLE_FETCHER = "theme";

const STYLE_BOUTON =
  "items-center gap-2 rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring";

/**
 * Thème à appliquer : celui en cours d'envoi s'il y en a un (la page change tout de suite),
 * sinon celui lu dans le cookie par le loader de root, sinon null pour suivre le système.
 */
export function useThemeChoisi(): Theme | null {
  const envoi = useFetcher({ key: CLE_FETCHER }).formData?.get(CHAMP_THEME);
  const racine = useRouteLoaderData<{ theme: Theme | null }>("root");
  if (estTheme(envoi)) return envoi;
  return racine?.theme ?? null;
}

/**
 * Bascule clair / sombre. Les deux boutons sont rendus et le CSS montre celui qui mène à
 * l'autre thème : le serveur n'a pas besoin de connaître le réglage du système.
 */
export function BasculeTheme() {
  const fetcher = useFetcher({ key: CLE_FETCHER });
  const { pathname, search } = useLocation();
  return (
    <fetcher.Form method="post" action="/theme">
      {/* Sans JavaScript seulement : l'action ramène alors le visiteur sur cette page. */}
      <noscript>
        <input type="hidden" name="retour" value={pathname + search} />
      </noscript>
      <button type="submit" name={CHAMP_THEME} value="sombre" className={`inline-flex dark:hidden ${STYLE_BOUTON}`}>
        <MoonIcon aria-hidden className="size-4" />
        Passer en sombre
      </button>
      <button type="submit" name={CHAMP_THEME} value="clair" className={`hidden dark:inline-flex ${STYLE_BOUTON}`}>
        <SunIcon aria-hidden className="size-4" />
        Passer en clair
      </button>
    </fetcher.Form>
  );
}
