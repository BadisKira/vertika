import type { ReactNode } from "react";

import { EnTete } from "~/components/en-tete";
import { MISE_A_JOUR } from "~/lib/legal";

export type SectionLegale = { id: string; titre: string; contenu: ReactNode };

const formatDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });

/**
 * Gabarit des pages légales : titre sur le tapis vert, sommaire à gauche (repris des
 * sections), articles numérotés à droite. Les sections sont des données pour que le
 * sommaire et le texte ne puissent pas diverger.
 */
export function PageLegale({
  titre,
  chapo,
  enAvant,
  sections,
}: {
  titre: string;
  chapo: ReactNode;
  /** Bloc mis en avant sous le chapô (l'adresse de signalement, par exemple). */
  enAvant?: ReactNode;
  sections: SectionLegale[];
}) {
  return (
    <>
      <section className="tapis-grille text-papier">
        <EnTete />
        <div className="mx-auto max-w-6xl px-5 pb-12 pt-8 sm:px-8 sm:pb-16 sm:pt-12">
          <h1 className="font-etroit text-[clamp(2.75rem,7vw,5.5rem)] font-extrabold leading-[0.9] tracking-[-0.01em]">
            {titre}
          </h1>
          <p className="mt-5 text-sm text-papier/70">
            Mise à jour le{" "}
            <time dateTime={MISE_A_JOUR}>{formatDate.format(new Date(MISE_A_JOUR))}</time>
          </p>
        </div>
      </section>

      <main className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[15rem_1fr] lg:gap-16">
        <nav aria-labelledby="sommaire" className="lg:sticky lg:top-8 lg:self-start">
          <h2 id="sommaire" className="text-sm font-semibold">
            Sommaire
          </h2>
          <ol className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            {sections.map((section, i) => (
              <li key={section.id} className="grid grid-cols-[1.5rem_1fr]">
                <span className="tabular-nums">{i + 1}</span>
                <a
                  href={`#${section.id}`}
                  className="rounded-sm underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {section.titre}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="min-w-0">
          <div className="texte-legal max-w-[68ch] text-lg">{chapo}</div>
          {enAvant && <div className="mt-8 max-w-[68ch]">{enAvant}</div>}
          <ol className="mt-4">
            {sections.map((section, i) => (
              <li
                key={section.id}
                id={section.id}
                className="grid scroll-mt-8 grid-cols-[2.5rem_1fr] gap-3 border-b border-border py-9 last:border-b-0 sm:grid-cols-[3.5rem_1fr] sm:gap-4"
              >
                <span
                  aria-hidden="true"
                  className="font-etroit text-4xl font-extrabold leading-[0.8] text-primary tabular-nums sm:text-5xl"
                >
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <h2 className="text-xl font-semibold">{section.titre}</h2>
                  <div className="texte-legal mt-3 max-w-[68ch]">{section.contenu}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </main>
    </>
  );
}

/** Lien externe du corps de texte, ouvert dans un nouvel onglet. */
export function LienExterne({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <span className="sr-only"> (nouvel onglet)</span>
    </a>
  );
}

/** Adresse e-mail cliquable. */
export function LienEmail({ adresse }: { adresse: string }) {
  return <a href={`mailto:${adresse}`}>{adresse}</a>;
}
