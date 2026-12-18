# Vertika — site et API

React Router 8 (mode framework, rendu serveur) sur Cloudflare Workers.
Voir le README à la racine pour le démarrage complet.

```bash
npm run dev        # http://localhost:5173 (workerd en local)
npm run typecheck  # wrangler types + typegen React Router + tsc
npm test           # tests unitaires (vitest)
npm run build
```

- Configuration publique : `wrangler.jsonc` (`vars`, et `env.production` pour la production)
- Secrets : `.dev.vars` en local (modèle : `.dev.vars.example`), `wrangler secret put` en production
- Variables d'environnement dans le code : `import { env } from "cloudflare:workers"`
- Les fichiers `*.server.ts` ne sont jamais envoyés au navigateur
