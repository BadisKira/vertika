import { defineConfig } from "vitest/config";

// Configuration séparée de vite.config.ts : les tests unitaires n'ont pas
// besoin des plugins Cloudflare et React Router.
export default defineConfig({
  test: {
    include: ["app/**/*.test.ts"],
  },
});
