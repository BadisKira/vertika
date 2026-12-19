import { env } from "cloudflare:workers";
import { Link } from "react-router";

import { Decoupe } from "~/components/accueil/decoupe";
import { creditsForDuration } from "~/lib/credits";
import { getLimits } from "~/lib/limits";
import type { Route } from "./+types/home";

/** Crédits offerts à l'inscription : même valeur que le déclencheur SQL (migration init). */
const CREDITS_OFFERTS = 30;

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Vertika — vos vidéos longues en clips verticaux" },
    {
      name: "description",
      content:
        "Vertika découpe vos vidéos longues en clips verticaux recadrés et sous-titrés, prêts pour TikTok, Reels et Shorts.",
    },
  ];
}

export function loader() {
  const limites = getLimits(env);
  return {
    maxMinutes: Math.floor(limites.maxSourceSeconds / 60),
    minMinutes: Math.ceil(limites.minSourceSeconds / 60),
    maxGo: Math.floor(limites.maxUploadBytes / 1024 ** 3),
    maxClips: limites.maxClipsPerJob,
  };
}

function dureeSource(minutes: number): string {
  if (minutes === 60) return "Une heure";
  if (minutes % 60 === 0) return `${minutes / 60} heures`;
  return `${minutes} minutes`;
}

const EXEMPLE_AUTO_S = 42 * 60 + 10;
const EXEMPLE_PASSAGES_S = [95, 140, 145]; // 1 min 35, 2 min 20, 2 min 25

export default function Home({ loaderData }: Route.ComponentProps) {
  const { maxMinutes, minMinutes, maxGo, maxClips } = loaderData;
  const totalPassagesS = EXEMPLE_PASSAGES_S.reduce((a, b) => a + b, 0);

  return (
    <>
      <section className="tapis-grille text-papier">
        <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <Link
            to="/"
            className="font-etroit rounded-sm text-2xl font-extrabold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
          >
            Vertika
          </Link>
          <Link
            to="/connexion"
            className="rounded-sm text-sm font-medium text-papier/85 underline-offset-4 hover:text-papier hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jaune"
          >
            Se connecter
          </Link>
        </header>

        <div className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-16">
          <h1 className="font-etroit text-[clamp(3rem,9vw,7rem)] font-extrabold leading-[0.9] tracking-[-0.01em]">
            <span className="block">{dureeSource(maxMinutes)} de vidéo.</span>
            <span className="block">Jusqu'à {maxClips} clips verticaux.</span>
          </h1>
          <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-[46ch] text-lg leading-relaxed text-papier/85">
              Envoyez une vidéo longue. Vertika repère les meilleurs passages, recadre sur le
              visage et ajoute les sous-titres. Vous récupérez des clips prêts pour TikTok, Reels
              et Shorts.
            </p>
            <Link
              to="/connexion"
              className="inline-flex h-12 shrink-0 items-center justify-center self-start rounded-md bg-jaune px-6 text-base font-semibold text-encre transition-colors hover:bg-[#ffdd6b] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-papier lg:self-auto"
            >
              Essayer avec {CREDITS_OFFERTS} minutes offertes
            </Link>
          </div>

          <div className="mt-14 sm:mt-20">
            <Decoupe />
          </div>
        </div>
      </section>

      <main>
        <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
          <h2 className="font-etroit text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">
            De la vidéo aux clips, en trois étapes
          </h2>
          <ol className="divide-y divide-border border-y border-border">
            <Etape numero={1} titre="Envoyez votre vidéo">
              Un fichier MP4 ou MOV de {minMinutes} à {maxMinutes} minutes, jusqu'à {maxGo} Go.
              Toutes les langues sont reconnues.
            </Etape>
            <Etape numero={2} titre="Choisissez vos réglages">
              De 1 à {maxClips} clips, de 15 à 30 secondes, de 30 à 60 secondes ou la durée que
              Vertika juge la meilleure. Un style de sous-titres parmi trois, une musique ou aucune.
            </Etape>
            <Etape numero={3} titre="Récupérez vos clips">
              Chaque clip est recadré sur la personne qui parle et sous-titré, avec un titre et une
              accroche que vous pouvez modifier. Un e-mail vous prévient quand tout est prêt.
            </Etape>
          </ol>
        </section>

        <section className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
            <h2 className="font-etroit max-w-[20ch] text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">
              Laissez Vertika chercher, ou montrez-lui où regarder
            </h2>
            <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-0 md:divide-x md:divide-border">
              <Mode
                titre="Automatique"
                plages={[[0, 100]]}
                cout={`Une vidéo de 42 min 10 s coûte ${creditsForDuration(EXEMPLE_AUTO_S)} crédits.`}
                className="md:pr-12"
              >
                Vertika parcourt toute la vidéo et choisit lui-même les passages qui tiennent
                seuls. Vous payez la durée de la vidéo.
              </Mode>
              <Mode
                titre="Mes passages"
                plages={[
                  [12, 20],
                  [47, 58],
                  [76, 88],
                ]}
                cout={`Trois passages de 6 min 20 s au total coûtent ${creditsForDuration(totalPassagesS)} crédits.`}
                className="md:pl-12"
              >
                Vous indiquez de 1 à 5 plages, avec leur début et leur fin. Vertika ne cherche que
                dedans. Vous payez seulement la durée de ces plages.
              </Mode>
            </div>
            <p className="mt-16 max-w-[62ch] text-lg leading-relaxed">
              Un crédit correspond à une minute de vidéo, arrondie à la minute supérieure. Vous
              recevez {CREDITS_OFFERTS} crédits à l'inscription pour essayer. Sur le plan gratuit,
              les clips portent un filigrane Vertika.
            </p>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr] lg:gap-16">
            <h2 className="font-etroit text-3xl font-extrabold leading-none tracking-tight sm:text-4xl">
              Vos vidéos restent les vôtres
            </h2>
            <div className="grid gap-6 text-base leading-relaxed text-muted-foreground sm:grid-cols-2 sm:gap-10">
              <p>
                Envoyez uniquement des vidéos dont vous détenez les droits : vous le confirmez à
                chaque envoi. Un contenu signalé peut être retiré.
              </p>
              <p>
                Les vidéos envoyées sont supprimées au bout de 7 jours, les clips au bout de 30
                jours. Téléchargez ceux que vous voulez garder.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span className="font-etroit text-base font-extrabold text-foreground">Vertika</span>
          <nav aria-label="Informations légales" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/cgu" className="hover:text-foreground hover:underline">
              Conditions d'utilisation
            </Link>
            <Link to="/confidentialite" className="hover:text-foreground hover:underline">
              Confidentialité
            </Link>
            <Link to="/retrait" className="hover:text-foreground hover:underline">
              Signaler un contenu
            </Link>
          </nav>
        </div>
      </footer>
    </>
  );
}

function Etape({
  numero,
  titre,
  children,
}: {
  numero: number;
  titre: string;
  children: React.ReactNode;
}) {
  return (
    <li className="grid grid-cols-[3rem_1fr] gap-4 py-7 sm:grid-cols-[4.5rem_1fr]">
      <span className="font-etroit text-5xl font-extrabold leading-[0.8] text-primary tabular-nums sm:text-6xl">
        {numero}
      </span>
      <div>
        <h3 className="text-lg font-semibold">{titre}</h3>
        <p className="mt-1.5 max-w-[56ch] leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </li>
  );
}

function Mode({
  titre,
  plages,
  cout,
  className,
  children,
}: {
  titre: string;
  /** Plages sélectionnées, en pourcentage de la vidéo. */
  plages: [number, number][];
  cout: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div
        aria-hidden="true"
        className="tapis-grille relative h-14 overflow-hidden rounded-md [background-size:24px_24px,24px_24px,6px_6px,6px_6px]"
      >
        <div className="absolute inset-x-2 inset-y-2">
          {plages.map(([debut, fin]) => (
            <span
              key={debut}
              className="absolute inset-y-0 rounded-sm border-2 border-jaune bg-jaune/25"
              style={{ left: `${debut}%`, width: `${fin - debut}%` }}
            />
          ))}
        </div>
      </div>
      <h3 className="mt-6 text-xl font-semibold">{titre}</h3>
      <p className="mt-2 max-w-[48ch] leading-relaxed text-muted-foreground">{children}</p>
      <p className="mt-4 font-medium">{cout}</p>
    </div>
  );
}
