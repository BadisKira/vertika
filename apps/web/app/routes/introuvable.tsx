import { data } from "react-router";

/**
 * Sans cette route, une adresse inconnue ne correspond à aucune route : le loader de root
 * ne tourne pas et la page 404 ignore le thème choisi.
 */
export function loader() {
  throw data(null, { status: 404 });
}

/** Jamais affiché : le loader lève toujours une 404. Présent pour que la route rende une page. */
export default function Introuvable() {
  return null;
}
