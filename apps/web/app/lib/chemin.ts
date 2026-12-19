const BASE = "http://vertika.local";

/**
 * Chemin du site seulement, pour les paramètres « retour ». Le chemin est résolu comme le
 * ferait un navigateur (qui efface tabulations et sauts de ligne, et lit « \ » comme « / ») :
 * tout ce qui sortirait du site (« //autre-site », « /\autre-site », « /\t/autre-site »)
 * donne la valeur par défaut.
 */
export function cheminInterne(retour: string | null | undefined, defaut = "/"): string {
  if (!retour?.startsWith("/")) return defaut;
  const url = new URL(retour, BASE);
  if (url.origin !== BASE) return defaut;
  return url.pathname + url.search + url.hash;
}
