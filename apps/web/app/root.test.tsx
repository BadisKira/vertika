import { renderToString } from "react-dom/server";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";

import type { Theme } from "~/lib/theme";
import { Layout, loader } from "./root";

function balisesHtml(theme: Theme | null) {
  const Stub = createRoutesStub([
    { id: "root", path: "/", loader: () => ({ theme }), Component: () => <Layout>contenu</Layout> },
  ]);
  const html = renderToString(
    <Stub initialEntries={["/"]} hydrationData={{ loaderData: { root: { theme } } }} />,
  );
  return html.match(/<html[^>]*>/)?.[0] ?? "";
}

describe("thème de la page", () => {
  it("envoie la page directement dans le thème choisi", () => {
    expect(balisesHtml("sombre")).toMatch(/class="sombre"/);
    expect(balisesHtml("clair")).toMatch(/class="clair"/);
  });

  it("laisse le système décider quand rien n'est choisi", () => {
    expect(balisesHtml(null)).not.toMatch(/class=/);
  });

  it("lit le thème dans le cookie de la requête", async () => {
    const request = new Request("http://localhost/", { headers: { Cookie: "theme=sombre" } });
    expect(await loader({ request } as Parameters<typeof loader>[0])).toEqual({ theme: "sombre" });
  });
});
