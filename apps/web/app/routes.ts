import { type RouteConfig, index, layout, prefix, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("cgu", "routes/legal.cgu.tsx"),
  route("confidentialite", "routes/legal.confidentialite.tsx"),
  route("retrait", "routes/legal.retrait.tsx"),
  route("theme", "routes/theme.ts"),
  route("tarifs", "routes/tarifs.tsx"),
  route("connexion", "routes/connexion.tsx"),
  route("auth/callback", "routes/auth.callback.ts"),
  route("deconnexion", "routes/deconnexion.ts"),
  // Espace connecté : la mise en page vérifie la session (VTK-004).
  ...prefix("app", [
    layout("routes/app/layout.tsx", [
      index("routes/app/nouveau-projet.tsx"),
      route("bibliotheque", "routes/app/bibliotheque.tsx"),
      route("tableau-de-bord", "routes/app/tableau-de-bord.tsx"),
    ]),
  ]),
  route("api/health", "routes/api.health.ts"),
  // Toute autre adresse : 404, rendue par l'ErrorBoundary de root avec le thème choisi.
  route("*", "routes/introuvable.tsx"),
] satisfies RouteConfig;
