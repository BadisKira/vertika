# Vertika

Vertika transforme une vidéo longue en clips verticaux sous-titrés pour TikTok, Reels et Shorts.
L'architecture complète est décrite dans le document « Architecture — outil de clipping vidéo IA ».

## Organisation du dépôt

```text
vertika/
├─ apps/web/                 Site et API : React Router 8 sur Cloudflare Workers
├─ processing/               Workers Python : pipeline vidéo (ffmpeg, MediaPipe), déployés sur Modal
│  ├─ Dockerfile             Image unique : développement local, CI et production Modal
│  ├─ modal_app.py           Déploiement Modal (worker, cron, endpoint de lancement)
│  ├─ src/vertika_processing/
│  └─ tests/
├─ supabase/                 Configuration locale et migrations SQL
├─ infra/seaweedfs/          Identifiants du stockage S3 local
├─ assets/fonts/             Police des sous-titres (Montserrat, licence OFL)
├─ docker-compose.yml        Stockage S3 local + worker Python
└─ Makefile                  Commandes courantes (`make` pour la liste)
```

## Ce qui tourne dans Docker, et pourquoi pas tout

| Composant | Comment il tourne en local | Pourquoi |
| --- | --- | --- |
| Worker Python | Docker (`make up`) | ffmpeg, MediaPipe et les polices doivent être identiques chez les deux développeurs et en production. Modal construit la même image à partir du même Dockerfile. |
| Stockage S3 | Docker : SeaweedFS (`make up`) | Remplace R2 hors ligne. MinIO ne publie plus d'images Docker gratuites depuis octobre 2025. |
| Supabase | Docker, lancé par sa CLI (`make db`) | La CLI gère elle-même ses conteneurs. Les recopier dans notre Compose serait une copie à maintenir. |
| Site React Router | Sur la machine (`make web`) | Il tourne déjà dans workerd, le runtime de Cloudflare, identique à la production. Dans Docker, le rechargement à chaud serait plus lent, surtout sur Mac. |

## Prérequis

- Docker avec Compose v2 (Docker Desktop sur Mac et Windows)
- Node.js 22.22 ou plus récent (exigé par React Router 8)
- pnpm 10, la version fixée dans le champ `packageManager` du `package.json` racine : `corepack enable` l'installe automatiquement
- `make`

## Premier démarrage

```bash
make setup     # .env, apps/web/.dev.vars, supabase/.env, dépendances pnpm, image du worker
make db        # Supabase local ; noter les clés affichées
```

Copier `anon key` et `service_role key` affichées par `make db` dans `apps/web/.dev.vars`
(`SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). `pnpm exec supabase status` les réaffiche.

### Connexion (Google et lien magique)

Il faut un client OAuth Google de type « Application Web » (Google Cloud → Google Auth Platform).

- **Avec Supabase local** : client ID et secret dans `supabase/.env`
  (`SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID`, `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET`), URI de redirection
  Google `http://127.0.0.1:54321/auth/v1/callback`. Les liens magiques arrivent dans Mailpit (port 54324).
- **Avec le projet Supabase en ligne** (sans Docker) : dans `apps/web/.dev.vars`, ajouter
  `SUPABASE_URL=https://<ref>.supabase.co` et prendre les clés de ce projet. Dans le tableau de bord Supabase :
  provider Google activé, et `http://localhost:5173/auth/callback**` dans Authentication → URL Configuration
  → Redirect URLs. URI de redirection Google : `https://<ref>.supabase.co/auth/v1/callback`. Les liens
  magiques partent alors par l'e-mail de Supabase (quelques envois par heure), pas par Mailpit.

En développement, le terminal de `make web` affiche tout ce que Supabase renvoie à chaque connexion
(utilisateur, identités, métadonnées Google, revendications du jeton ; les jetons eux-mêmes sont masqués).

### Abonnements (Stripe, mode test)

Sans ces variables, la page `/tarifs` ne s'affiche pas (le reste du site fonctionne).

1. Tableau de bord Stripe en **mode test** → Developers → API keys : la clé `sk_test_…` va dans
   `STRIPE_SECRET_KEY` (`apps/web/.dev.vars`).
2. Product catalog : un produit par plan (Starter, Pro, Business), chacun avec un prix récurrent mensuel.
   L'identifiant de chaque prix (`price_…`) va dans `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_BUSINESS`.
3. Payer avec la carte de test `4242 4242 4242 4242` (date future, n'importe quel code).

Les montants affichés sur `/tarifs` sont lus chez Stripe : **changer un prix** = créer le nouveau prix
dans Stripe et remplacer l'identifiant dans la variable du plan. Les crédits mensuels de chaque plan sont
dans `apps/web/app/lib/plans.ts` (provisoires). Le client Stripe est créé au premier passage en caisse
et enregistré dans `profiles.stripe_customer_id`, un seul par profil.

```bash
make up        # SeaweedFS + création du bucket + worker Python
make web       # site sur http://localhost:5173
```

Vérifications rapides :

- http://localhost:5173/api/health répond `{"ok": true, …}`
- http://localhost:54323 ouvre Supabase Studio : les tables `jobs`, `sources`, `clips`… existent
- `make logs` affiche « worker … démarré »

## Ports locaux

| Port | Service |
| --- | --- |
| 5173 | Site (Vite + workerd) |
| 8333 | Stockage S3 (SeaweedFS) |
| 54321 | API Supabase |
| 54322 | Postgres |
| 54323 | Supabase Studio |
| 54324 | Mailpit (e-mails de connexion en local) |

## Limites de la source et des clips

Réglables sans toucher au code. **Mêmes noms et mêmes défauts** sur le site et sur le worker ;
un test (`apps/web/app/lib/limits.test.ts`, lancé par `pnpm test` et en CI) échoue si les défauts divergent.

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `MAX_SOURCE_SECONDS` | 3600 | Durée maximale de la vidéo source (`source_too_long` au-delà) |
| `MIN_SOURCE_SECONDS` | 120 | Durée minimale de la vidéo source (`source_too_short` en dessous) |
| `MAX_UPLOAD_BYTES` | 4294967296 (4 Go) | Taille maximale d'un upload |
| `MAX_CLIPS_PER_JOB` | 5 | Nombre maximal de clips demandés |

- Site : section `vars` de `apps/web/wrangler.jsonc` (et `env.production.vars`, les `vars` n'étant pas
  héritées), ou variables du Worker dans le tableau de bord Cloudflare. Lues par `app/lib/limits.ts`.
- Worker : défauts dans `LIMIT_DEFAULTS` (`processing/src/vertika_processing/config.py`), remplaçables par
  le secret Modal `vertika-processing` en production ou par `.env` en local. Une valeur invalide arrête le démarrage.

Pour changer une limite partout, modifier les deux valeurs par défaut (le test l'impose), ou la même
variable des deux côtés en production.

## Interface du site

| Besoin | Choix |
|---|---|
| Styles | Tailwind CSS v4 (`app/app.css`) |
| Composants | [shadcn/ui](https://ui.shadcn.com) sur Radix : le code est copié dans `app/components/ui`, on le modifie librement |
| Icônes | `lucide-react` |
| Validation (formulaires et `action`) | `zod` : un même schéma côté client et côté serveur |
| Notifications | `sonner`, déjà monté dans `root.tsx` (`import { toast } from "sonner"`) |

Ajouter un composant (depuis `apps/web`) : `pnpm dlx shadcn@latest add <nom>`.

Le thème suit le réglage du système (`prefers-color-scheme`) tant que le visiteur n'a rien choisi.
La bascule du pied de page enregistre son choix dans un cookie `theme` (`clair` ou `sombre`) ;
le loader de `root.tsx` le lit et pose la classe `.clair` ou `.sombre` sur `<html>`, sans flash
au chargement. La variante `dark:` de Tailwind (définie dans `app.css`) suit cette classe, sinon
le système : écrire `dark:…`, jamais de classe `.dark`. Pas de polices Google non plus, car elles
transmettent l'IP des visiteurs à Google.

## Commandes

`make` affiche la liste. Les plus utilisées :

| Commande | Effet |
| --- | --- |
| `make test` | Types et tests du site, puis tests du worker dans son conteneur |
| `make db-reset` | Recrée la base et rejoue les migrations |
| `make logs` | Journaux du worker |
| `make down` | Arrête les conteneurs (les données S3 restent dans un volume) |

Le code de `processing/src` est monté dans le conteneur : après une modification,
`docker compose restart processing` suffit. Un changement de dépendances demande `make up` (rebuild).

## État du projet

Fait :

- Schéma SQL complet, avec sécurité par ligne (RLS), réservation de crédits, remboursement et remise en file (`supabase/migrations`)
- Worker : réclamation des tâches, verrou prolongé toutes les 60 s, reprise à l'étape interrompue, classement des erreurs
- Étapes 1 (vérification ffprobe) et 2 (extraction audio)
- Site : page d'accueil, `/api/health`, calcul des crédits, URL signées S3
- Site : connexion Google et lien magique, espace connecté `/app` protégé (`requireUser`)
- Site : page `/tarifs` et souscription par Stripe Checkout (les crédits au paiement viennent avec le webhook, VTK-006)
- Déploiement Modal (`processing/modal_app.py`) et CI GitHub Actions

À faire, dans l'ordre du pipeline : transcription (Groq), choix des moments (Gemini), ajustement des bornes,
recadrage (MediaPipe), rendu (ffmpeg), livraison. Chaque fichier de `processing/src/vertika_processing/pipeline/`
décrit ce qu'il doit faire. Tant qu'une étape manque, la tâche échoue avec `not_implemented` et les crédits sont rendus.

Côté site : envoi des fichiers, création des tâches, éditeur de clips, webhook Stripe et portail client.

## Production

- Site : `cd apps/web && pnpm exec wrangler deploy --env production`, après `wrangler secret put <NOM> --env production`
  pour chaque secret de `.dev.vars.example`, et après avoir remplacé les valeurs `<…>` de `wrangler.jsonc`.
- Worker : créer le secret Modal `vertika-processing` (liste dans `processing/modal_app.py`), puis
  `modal deploy processing/modal_app.py`.
- Base : `pnpm exec supabase link --project-ref <ref>` puis `pnpm exec supabase db push`.
- Connexion : dans le tableau de bord Supabase, Site URL = le domaine de production, et
  `https://<domaine>/auth/callback**` dans les Redirect URLs ; `APP_URL` de `wrangler.jsonc` à jour.
- Stripe : clé `sk_live_…` et identifiants des prix du mode live (différents du mode test) dans les secrets
  `STRIPE_SECRET_KEY` et `STRIPE_PRICE_*`.
