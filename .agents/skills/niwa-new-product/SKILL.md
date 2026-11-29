---
name: niwa-new-product
description: >-
  End-to-end scaffolding checklist and conventions for launching a new product
  in the Niwa monorepo (apps/<product>-api, apps/<product>-web,
  packages/validators/<product>, port allocation, root package.json scripts,
  GitHub Actions deploy.yml filters & Cloudflare secrets, auth-api RBAC/app
  registration, apps/web ecosystem showcase, and AGENTS.md updates). Use this
  skill whenever creating or bootstrapping a new product or app in niwa.
---

# Niwa New Product Scaffolding Guide

Use this skill alongside `niwa-api-architecture`, `niwa-web-architecture`, and `niwa-ui-design-system` whenever adding a new product (`<product>`) to the `niwa` monorepo.

## 1. Naming & Workspace Conventions

Every new full-stack product creates **three workspace packages** (automatically picked up by `pnpm-workspace.yaml` globs `apps/*`, `packages/*`, `packages/validators/*`):

| Artifact | Path | Package Name | Cloudflare Worker | Custom Domain |
| :--- | :--- | :--- | :--- | :--- |
| Shared validators | `packages/validators/<product>` | `@niwa/<product>-validators` | — | — |
| Backend API | `apps/<product>-api` | `@niwa/<product>-api` | `niwa-<product>-api` | `<product>.api.hendrasadewa.com` |
| Frontend Web | `apps/<product>-web` | `@niwa/<product>-web` | `niwa-<product>-web` | `<product>.hendrasadewa.com` |

- Always use `"catalog:"` for shared dependencies defined in root `pnpm-workspace.yaml`.
- Never commit nested `pnpm-lock.yaml` or `pnpm-workspace.yaml` inside sub-apps.
- All Cloudflare configs must use **`wrangler.jsonc`** (never `wrangler.toml`).

## 2. Dev Port Allocation Registry

Assign the next unused port in both tables to avoid local dev collisions:

| Product | API Port (`apps/*-api`) | Web Port (`apps/*-web`) |
| :--- | :--- | :--- |
| `web` | `8790` (`web-api`) | `3000` (`web`) |
| `pustaka` | `8787` (`pustaka-api`) | `3001` (`pustaka-web`) |
| `open-po` | `8789` (`open-po-api`) | `3002` (`open-po-webapp`) |
| `auth` | `8788` (`auth-api`) | `3003` (`auth-web`, Vite) |
| `blog` | `8791` (`blog-api`) | `3004` (`blog-web`) |
| `toko` | `8792` (`toko-api`) | `3005` (`toko-web`) |
| `labs` | — | `5173` (`labs`, Vite) |
| **Next new product** | **`8793+`** | **`3006+`** |

## 3. End-to-End Scaffolding Workflow

Read [references/checklist.md](./references/checklist.md) for exact file templates, then execute in order:

1. **Create `packages/validators/<product>`**:
   - Add `package.json` (`@niwa/<product>-validators`, `zod: "catalog:"`, `typecheck` script), `tsconfig.json` extending `../../../tsconfig.base.json`, and `src/index.ts`.
2. **Create `apps/<product>-api`** *(follow `niwa-api-architecture`)*:
   - Add `wrangler.jsonc` with `name: "niwa-<product>-api"`, `dev.port`, `ALLOWED_ORIGINS`, `AUTH_API` Service Binding, D1 (`DB`) + R2 (`BUCKET`) bindings as needed.
   - Add `drizzle.config.ts`, `src/db/schema.ts`, `src/index.ts`, layered `errors/`, `middlewares/`, `validators/`, `repositories/`, `services/`, `routes/`.
   - Run `pnpm --filter @niwa/<product>-api db:generate` to create initial D1 migrations.
3. **Create `apps/<product>-web`** *(follow `niwa-web-architecture` & `niwa-ui-design-system`)*:
   - Choose Archetype A (Next.js 16 + `@opennextjs/cloudflare`) for SEO/SSR apps or Archetype B (Vite 8 + React Router v8) for client-only SPAs.
   - Configure `transpilePackages` in `next.config.ts`, `<PRODUCT>_API` Service Binding in `wrangler.jsonc`, universal Niwa favicons from `packages/ui/src/assets/`, `data-brand`, and `AGENTS.md` (preserving the Next.js rules block).
   - If the product introduces a new brand color, add its palette scale to `packages/ui/src/styles/tokens.css`, `packages/ui/src/tokens/index.ts`, and `apps/labs/src/routes/design-tokens/`.
4. **Update Root `package.json`**:
   - Add `dev:<product>`, `dev:<product>-web`, `deploy:<product>`, and `deploy:<product>-web` scripts.
5. **Update `.github/workflows/deploy.yml`**:
   - Add `<product>-api` and `<product>-web` to `workflow_dispatch.inputs.app.options`.
   - Add `<product>_api` and `<product>_web` outputs in `jobs.changes` and dependency paths in `dorny/paths-filter` (include every consumed `packages/*` path!).
   - Add `deploy-<product>-api` (needs `[changes, deploy-auth-api]`, runs `typecheck` → `db:migrate:remote` → `deploy`) and `deploy-<product>-web` (needs `[changes, deploy-<product>-api]`, runs `typecheck` → `deploy`).
   - **Critical**: Include `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `env:` on **both** deploy jobs, plus all `NEXT_PUBLIC_*` build-time env vars on the web job.
6. **Provision Cloudflare & Auth**:
   - Create D1 database (`wrangler d1 create <product>-db`) and R2 bucket (`wrangler r2 bucket create <product>-media`), then paste the production `database_id` into `apps/<product>-api/wrangler.jsonc`.
   - If authenticated via Niwa SSO, register the app ID, roles/permissions, and allowed redirect origins in `apps/auth-api`.
7. **Update Ecosystem Docs & Showcase**:
   - Add the new product to `apps/web` ecosystem showcase (when ready for public listing).
   - Update root `AGENTS.md` (workspace structure + dev commands) and this skill's Port Allocation Registry.

## 4. Verification Checklist

Before finishing product scaffolding:
1. Run `pnpm install` at the repo root so `pnpm-lock.yaml` is updated cleanly.
2. Run `pnpm typecheck` across the entire monorepo (`pnpm typecheck`).
3. Run `pnpm --filter @niwa/<product>-web build` to confirm OpenNext/Next.js or Vite builds cleanly.
4. Double-check `.github/workflows/deploy.yml`:
   - `dorny/paths-filter` lists every `packages/*` directory imported by the API and Web app.
   - Both deploy jobs have `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in `env:`.
5. Confirm `wrangler.jsonc` has no placeholder `database_id` before merging to `main`.
