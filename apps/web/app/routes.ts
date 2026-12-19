import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("cgu", "routes/legal.cgu.tsx"),
  route("confidentialite", "routes/legal.confidentialite.tsx"),
  route("retrait", "routes/legal.retrait.tsx"),
  route("theme", "routes/theme.ts"),
  route("api/health", "routes/api.health.ts"),
  // Toute autre adresse : 404, rendue par l'ErrorBoundary de root avec le thème choisi.
  route("*", "routes/introuvable.tsx"),
] satisfies RouteConfig;
