import { renderToString } from "react-dom/server";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";

import { PiedDePage } from "./pied-de-page";

function rendre() {
  const Stub = createRoutesStub([{ path: "/", Component: PiedDePage }]);
  return renderToString(<Stub initialEntries={["/"]} />);
}

describe("PiedDePage", () => {
  it.each(["/cgu", "/confidentialite", "/retrait"])("contient un lien vers %s", (chemin) => {
    expect(rendre()).toContain(`href="${chemin}"`);
  });
});
