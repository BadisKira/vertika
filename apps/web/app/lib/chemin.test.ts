import { describe, expect, it } from "vitest";

import { cheminInterne } from "./chemin";

describe("cheminInterne", () => {
  it("garde un chemin du site, avec sa requête", () => {
    expect(cheminInterne("/app/bibliotheque?tri=recent")).toBe("/app/bibliotheque?tri=recent");
  });

  it.each([
    ["URL absolue", "https://exemple.com/app"],
    ["schéma relatif", "//exemple.com"],
    ["barre oblique inverse", "/\\exemple.com"],
    ["tabulation que le navigateur efface", "/\t/exemple.com"],
    ["saut de ligne que le navigateur efface", "/\n/exemple.com"],
    ["chemin relatif", "app"],
  ])("refuse une sortie du site (%s)", (_cas, retour) => {
    expect(cheminInterne(retour, "/app")).toBe("/app");
  });

  it("rend la valeur par défaut sans retour", () => {
    expect(cheminInterne(null, "/app")).toBe("/app");
  });
});
