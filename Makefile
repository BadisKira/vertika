# Commandes courantes de Vertika. `make` seul affiche la liste.
.DEFAULT_GOAL := help
.PHONY: help setup db db-stop db-reset up down logs web test test-web test-processing lint

help: ## Affiche cette aide
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

setup: ## Première installation : fichiers d'environnement et dépendances
	@test -f .env || cp .env.example .env
	@test -f apps/web/.dev.vars || cp apps/web/.dev.vars.example apps/web/.dev.vars
	@test -f supabase/.env || cp supabase/.env.example supabase/.env
	pnpm install --frozen-lockfile
	docker compose build

db: ## Démarre Supabase en local (Postgres, Auth, Realtime, Studio sur :54323)
	pnpm exec supabase start

db-stop: ## Arrête Supabase
	pnpm exec supabase stop

db-reset: ## Recrée la base locale et rejoue les migrations
	pnpm exec supabase db reset

up: ## Démarre SeaweedFS et le worker Python
	docker compose up -d --build

down: ## Arrête les conteneurs
	docker compose down

logs: ## Suit les journaux du worker
	docker compose logs -f processing

web: ## Lance le site sur http://localhost:5173
	cd apps/web && pnpm dev

test: test-web test-processing ## Lance tous les tests

test-web: ## Types et tests du site
	cd apps/web && pnpm typecheck && pnpm test

test-processing: ## Tests du worker, dans son conteneur (avec ffmpeg)
	docker compose run --rm --no-deps processing pytest

lint: ## Vérifie le style du code Python
	docker compose run --rm --no-deps processing ruff check src tests
	docker compose run --rm --no-deps processing ruff format --check src tests
