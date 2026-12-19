import { describe, expect, it } from "vitest";

import { lireTheme } from "./theme";

describe("lireTheme", () => {
  it("lit le thème choisi dans le cookie", () => {
    expect(lireTheme("theme=sombre")).toBe("sombre");
    expect(lireTheme("autre=1; theme=clair")).toBe("clair");
  });

  it("suit le système sans cookie ou avec une valeur inconnue", () => {
    expect(lireTheme(null)).toBeNull();
    expect(lireTheme("autre=1")).toBeNull();
    expect(lireTheme("theme=violet")).toBeNull();
    expect(lireTheme("theme=%%%")).toBeNull();
  });
});
