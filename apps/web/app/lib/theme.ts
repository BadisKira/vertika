/**
 * Thème choisi par le visiteur, gardé dans un cookie que le serveur lit pour envoyer
 * directement la page dans le bon thème. Sans choix, le site suit le système.
 */
export const THEMES = ["clair", "sombre"] as const;
export type Theme = (typeof THEMES)[number];

const NOM_COOKIE = "theme";

/** Nom du champ envoyé par la bascule et lu par l'action /theme. */
export const CHAMP_THEME = "theme";

export function estTheme(valeur: unknown): valeur is Theme {
  return THEMES.includes(valeur as Theme);
}

/** Thème lu dans l'en-tête Cookie, ou null pour suivre le système. */
export function lireTheme(enTeteCookie: string | null): Theme | null {
  for (const morceau of enTeteCookie?.split(";") ?? []) {
    const [nom, valeur] = morceau.trim().split("=");
    if (nom === NOM_COOKIE && estTheme(valeur)) return valeur;
  }
  return null;
}

const UN_AN = 60 * 60 * 24 * 365;

/** En-tête Set-Cookie qui retient le thème un an sur tout le site. */
export function cookieTheme(theme: Theme): string {
  return `${NOM_COOKIE}=${theme}; Path=/; Max-Age=${UN_AN}; SameSite=Lax; HttpOnly`;
}
