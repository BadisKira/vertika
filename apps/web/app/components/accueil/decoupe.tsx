import { cn } from "~/lib/utils";

/**
 * Illustration du haut de la page d'accueil : la forme d'onde d'une vidéo longue, trois passages
 * sélectionnés, et les trois clips verticaux qui en sortent. Données fictives, purement visuelles.
 */

const SOURCE_S = 58 * 60 + 12;
const BARRES = 132;

type Clip = {
  centreS: number;
  dureeS: number;
  titre: string;
  /** Sous-titre affiché dans le clip ; le mot entre crochets est celui prononcé à cet instant. */
  sousTitre: [string, string, string];
};

// Les centres tombent au milieu des trois colonnes (1/6, 1/2, 5/6) pour aligner passage, trait et clip.
const CLIPS: Clip[] = [
  {
    centreS: SOURCE_S / 6,
    dureeS: 34,
    titre: "Le jour où j'ai arrêté de tout planifier",
    sousTitre: ["Et là, j'ai", "tout", "lâché"],
  },
  {
    centreS: SOURCE_S / 2,
    dureeS: 52,
    titre: "Pourquoi personne ne lit vos e‑mails",
    sousTitre: ["Personne ne lit", "jusqu'au", "bout"],
  },
  {
    centreS: (SOURCE_S * 5) / 6,
    dureeS: 21,
    titre: "La question à poser en fin d'entretien",
    sousTitre: ["Posez", "toujours", "celle-ci"],
  },
];

// Largeur visuelle des sélections : la durée réelle serait invisible à cette échelle (34 s sur 58 min).
const LOUPE = 5;

function minutesSecondes(s: number): string {
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.round(s % 60)).padStart(2, "0")}`;
}

/** Hauteurs pseudo-aléatoires mais fixes : identiques au rendu serveur et dans le navigateur. */
function formeOnde(): number[] {
  let graine = 7;
  const hasard = () => {
    graine = (graine * 16807) % 2147483647;
    return graine / 2147483647;
  };
  return Array.from({ length: BARRES }, (_, i) => {
    const respiration = 0.55 + 0.45 * Math.sin(i / 5.3) * Math.sin(i / 17);
    return Math.max(0.12, Math.min(1, Math.abs(respiration) * 0.6 + hasard() * 0.5));
  });
}

const ONDE = formeOnde();

function plage(clip: Clip) {
  const largeur = ((clip.dureeS * LOUPE) / SOURCE_S) * 100;
  const gauche = (clip.centreS / SOURCE_S) * 100 - largeur / 2;
  return { gauche, largeur };
}

export function Decoupe() {
  return (
    <div
      role="img"
      aria-label="Une vidéo de 58 minutes dont trois passages deviennent trois clips verticaux sous-titrés."
    >
      <div aria-hidden="true">
        {/* Règle : graduations toutes les 5 minutes, repères chiffrés toutes les 10. */}
        <div className="relative h-6 text-[0.6875rem] text-papier/55 tabular-nums">
          {Array.from({ length: 12 }, (_, k) => k * 5).map((min) => (
            <span
              key={min}
              className="absolute bottom-0 flex flex-col items-start"
              style={{ left: `${((min * 60) / SOURCE_S) * 100}%` }}
            >
              {min % 10 === 0 && (
                // 50:00 chevaucherait la durée totale sur un écran étroit.
                <span className={cn("mb-1 -translate-x-px", min === 50 && "max-sm:invisible")}>
                  {min}:00
                </span>
              )}
              <span className={cn("w-px bg-papier/40", min % 10 === 0 ? "h-2" : "h-1")} />
            </span>
          ))}
          <span className="absolute right-0 top-0">{minutesSecondes(SOURCE_S)}</span>
        </div>

        {/* Forme d'onde de la vidéo source. */}
        <div className="relative mt-1 flex h-20 items-center gap-[2px] rounded-sm border border-papier/15 bg-tapis-fonce/70 px-1 sm:h-24">
          {ONDE.map((h, i) => {
            const t = ((i + 0.5) / BARRES) * SOURCE_S;
            const dedans = CLIPS.some((c) => {
              const { gauche, largeur } = plage(c);
              const pct = (t / SOURCE_S) * 100;
              return pct >= gauche && pct <= gauche + largeur;
            });
            return (
              <span
                key={i}
                className={cn("flex-1 rounded-full", dedans ? "bg-jaune" : "bg-papier/30")}
                style={{ height: `${h * 80}%` }}
              />
            );
          })}
          {CLIPS.map((c, i) => {
            const { gauche, largeur } = plage(c);
            return (
              <span
                key={c.titre}
                className="anim-selection absolute -inset-y-1.5 rounded-sm border-2 border-jaune"
                style={{
                  left: `${gauche}%`,
                  width: `${largeur}%`,
                  animationDelay: `${300 + i * 150}ms`,
                }}
              />
            );
          })}
        </div>

        {/* Les clips : une colonne par passage, centrée sous la sélection. */}
        <div className="grid grid-cols-3">
          {CLIPS.map((c, i) => (
            <div key={c.titre} className="flex flex-col items-center px-1.5 sm:px-3">
              <span
                className="anim-trait h-8 w-px bg-jaune sm:h-12"
                style={{ animationDelay: `${850 + i * 120}ms` }}
              />
              <div
                className="anim-clip w-full max-w-[13.5rem]"
                style={{ animationDelay: `${1050 + i * 120}ms` }}
              >
                <ClipVertical clip={c} />
                <p className="mt-3 hidden text-sm leading-snug text-papier/80 sm:block">
                  {c.titre}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ClipVertical({ clip }: { clip: Clip }) {
  const [avant, mot, apres] = clip.sousTitre;
  return (
    <div className="relative aspect-[9/16] overflow-hidden rounded-xl border border-papier/20 bg-tapis-fonce sm:rounded-2xl">
      {/* Silhouette recadrée sur le visage, comme le fera le rendu. */}
      <svg viewBox="0 0 90 160" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
        <circle cx="45" cy="62" r="17" fill="#2c5d50" />
        <path d="M8 160 C10 112 26 92 45 92 C64 92 80 112 82 160 Z" fill="#2c5d50" />
      </svg>
      <span className="absolute right-2 top-2 rounded bg-encre/60 px-1.5 py-0.5 text-[0.625rem] font-medium text-papier tabular-nums sm:text-xs">
        {minutesSecondes(clip.dureeS)}
      </span>
      <p className="font-etroit absolute inset-x-2 bottom-[22%] text-center text-[0.8125rem] font-extrabold leading-tight text-white [text-shadow:0_1px_3px_rgb(0_0_0/60%)] sm:text-xl">
        {avant}{" "}
        <span className="rounded-[0.2em] bg-jaune px-[0.15em] text-encre [text-shadow:none]">
          {mot}
        </span>{" "}
        {apres}
      </p>
    </div>
  );
}
