import { describe, expect, it } from "vitest";

import { lireTheme } from "~/lib/theme";
import { action } from "./theme";

function envoyer(theme: string, retour?: string) {
  const request = new Request("http://localhost/theme", {
    method: "POST",
    body: new URLSearchParams(retour === undefined ? { theme } : { theme, retour }),
  });
  return action({ request } as Parameters<typeof action>[0]);
}

describe("action /theme", () => {
  it("enregistre le thème choisi dans un cookie que le serveur relira", async () => {
    const reponse = await envoyer("sombre");
    const setCookie = reponse.headers.get("Set-Cookie") ?? "";

    expect(lireTheme(setCookie.split(";")[0])).toBe("sombre");
    expect(setCookie).toMatch(/Path=\//);
    expect(setCookie).toMatch(/Max-Age=31536000/);
    expect(setCookie).toMatch(/SameSite=Lax/);
  });

  it("refuse un thème inconnu sans poser de cookie", async () => {
    const reponse = await envoyer("violet");

    expect(reponse.status).toBe(400);
    expect(reponse.headers.get("Set-Cookie")).toBeNull();
  });

  it("sans JavaScript, ramène le visiteur sur sa page avec le cookie posé", async () => {
    const reponse = await envoyer("clair", "/cgu");

    expect(reponse.status).toBe(302);
    expect(reponse.headers.get("Location")).toBe("/cgu");
    expect(lireTheme(reponse.headers.get("Set-Cookie")?.split(";")[0] ?? null)).toBe("clair");
  });

  it("ne redirige jamais vers un autre site", async () => {
    const reponse = await envoyer("clair", "//exemple.com");

    expect(reponse.headers.get("Location")).toBe("/");
  });
});
