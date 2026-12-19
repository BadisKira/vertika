/**
 * Informations reprises par les pages légales (/cgu, /confidentialite, /retrait).
 * Les adresses utilisent le même domaine provisoire que APP_URL (wrangler.jsonc) :
 * à remplacer en même temps que lui.
 */

/** Date de la dernière modification des textes, à changer à chaque révision. */
export const MISE_A_JOUR = "2026-12-19";

export const EMAIL_RETRAIT = "retrait@vertika.example";
export const EMAIL_CONTACT = "contact@vertika.example";

/** Délai annoncé pour traiter un signalement. */
export const DELAI_RETRAIT_HEURES = 72;

/**
 * Durées de conservation annoncées. Elles doivent rester égales aux valeurs par défaut de
 * delete_after dans la migration SQL : legal.test.ts échoue si elles divergent.
 */
export const CONSERVATION = { sourcesJours: 7, clipsJours: 30 } as const;

export type SousTraitant = { nom: string; role: string; donnees: string };

export const SOUS_TRAITANTS: readonly SousTraitant[] = [
  {
    nom: "Supabase",
    role: "Base de données et connexion",
    donnees: "Adresse e-mail, compte, crédits, liste de vos vidéos et de vos clips",
  },
  {
    nom: "Cloudflare",
    role: "Hébergement du site et stockage des fichiers",
    donnees: "Vidéos envoyées, clips produits, adresse IP lors des visites",
  },
  {
    nom: "Modal",
    role: "Serveurs qui traitent les vidéos",
    donnees: "Vidéos envoyées, le temps du traitement",
  },
  {
    nom: "Groq",
    role: "Transcription de la parole",
    donnees: "Piste audio de la vidéo",
  },
  {
    nom: "Google (Gemini)",
    role: "Choix des passages et des titres",
    donnees: "Transcription horodatée de la vidéo",
  },
  {
    nom: "Stripe",
    role: "Paiement et factures",
    donnees: "Nom, adresse e-mail, moyen de paiement, historique des achats",
  },
  {
    nom: "PostHog",
    role: "Mesure d'audience et suivi des erreurs, hébergé dans l'Union européenne",
    donnees: "Pages consultées, actions dans l'application, erreurs, sans cookie tiers",
  },
];
