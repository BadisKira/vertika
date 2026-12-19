import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Configuration séparée de vite.config.ts : les tests unitaires n'ont pas
// besoin des plugins Cloudflare et React Router.
export default defineConfig({
  resolve: {
    alias: { "~": fileURLToPath(new URL("./app", import.meta.url)) },
  },
  test: {
    include: ["app/**/*.test.{ts,tsx}"],
  },
});
