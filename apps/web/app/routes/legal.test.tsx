import type { ComponentType } from "react";
import { renderToString } from "react-dom/server";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";

import { CONSERVATION, DELAI_RETRAIT_HEURES, EMAIL_RETRAIT, SOUS_TRAITANTS } from "~/lib/legal";
import Cgu from "./legal.cgu";
import Confidentialite from "./legal.confidentialite";
import Retrait from "./legal.retrait";

function rendre(Page: ComponentType) {
  const Stub = createRoutesStub([{ path: "/", Component: Page }]);
  // Texte sans balises, pour chercher des phrases sans dépendre du balisage.
  const html = renderToString(<Stub initialEntries={["/"]} />);
  const texte = html
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
  return { html, texte };
}

describe("page confidentialité", () => {
  const { html, texte } = rendre(Confidentialite);

  it("s'engage à respecter les exigences « Limited Use » de Google", () => {
    expect(texte).toContain("Limited Use");
    expect(html).toContain('href="https://developers.google.com/terms/api-services-user-data-policy"');
  });

  it("limite l'usage des données YouTube à la propriété et au téléchargement demandé", () => {
    expect(texte).toMatch(/vérifier que la vidéo provient de votre chaîne/);
    expect(texte).toMatch(/télécharger la vidéo dont vous avez collé le lien/);
  });

  it.each(SOUS_TRAITANTS.map((s) => s.nom))("cite le sous-traitant %s", (nom) => {
    expect(texte).toContain(nom);
  });
});

describe("page CGU", () => {
  const { html, texte } = rendre(Cgu);

  it("fait garantir par l'utilisateur qu'il détient les droits sur ses vidéos", () => {
    expect(texte).toMatch(/Vous garantissez détenir tous les droits/);
  });

  it("réserve à Vertika le droit de supprimer un contenu signalé", () => {
    expect(texte).toMatch(/Vertika peut supprimer, sans préavis, tout contenu signalé/);
    expect(html).toContain('href="/retrait"');
  });

  it("annonce les durées de conservation", () => {
    expect(texte).toContain(`vidéos envoyées sont supprimées ${CONSERVATION.sourcesJours} jours`);
    expect(texte).toContain(`clips sont supprimés ${CONSERVATION.clipsJours} jours`);
  });
});

describe("page retrait", () => {
  const { html, texte } = rendre(Retrait);

  it("donne l'adresse dédiée aux signalements", () => {
    expect(html).toContain(`href="mailto:${EMAIL_RETRAIT}"`);
  });

  it("annonce le délai de traitement", () => {
    expect(texte).toContain(`sous ${DELAI_RETRAIT_HEURES} heures`);
  });
});
