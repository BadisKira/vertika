import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("cgu", "routes/legal.cgu.tsx"),
  route("confidentialite", "routes/legal.confidentialite.tsx"),
  route("retrait", "routes/legal.retrait.tsx"),
  route("api/health", "routes/api.health.ts"),
] satisfies RouteConfig;
