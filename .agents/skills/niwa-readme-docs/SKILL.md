---
name: niwa-readme-docs
description: >-
  Canonical workflow and drift-detection checklist for maintaining root
  README.md and per-app README.md documentation across the Niwa monorepo.
  Use this skill whenever adding, renaming, or removing an app, shared package,
  validator, brand theme, dev script, or architectural convention—or when
  auditing README.md to keep it synchronized with package.json,
  pnpm-workspace.yaml, wrangler.jsonc, and AGENTS.md.
---

# Niwa README Documentation Maintenance

Keep root `README.md` (human onboarding & architecture overview) and per-app `apps/<app>/README.md` files accurate, scannable, and synchronized with the live monorepo without hand-guessing ports, scripts, or dependencies.

## 1. Sources of Truth (Always Verify Against Code)

Before editing any `README.md`, cross-check against these canonical files:

| README detail | Authoritative source |
| :--- | :--- |
| Active apps & package names | `apps/*/package.json` |
| Production domains, D1/R2, dev ports | `apps/*/wrangler.jsonc` & `apps/*/vite.config.ts` |
| Shared packages & exports | `packages/*/package.json`, `packages/validators/*/package.json` |
| Root dev/build/typecheck/deploy scripts | `package.json` |
| Tech stack & catalog versions | `pnpm-workspace.yaml` |
| `@niwa/ui` layers & brand themes | `packages/ui/package.json`, `packages/ui/src/tokens/index.ts` |
| App ↔ package dependency graph | `.github/workflows/deploy.yml` (`dorny/paths-filter`) |
| Local env templates | `apps/*/.dev.vars.example`, `apps/*/.env.example` |
| AI agent rules & workspace skills | `AGENTS.md`, `.agents/skills/` |

## 2. Canonical Root `README.md` Structure (All 6 Sections)

When auditing or updating root `README.md`, inspect and update every affected section in lockstep:

1. **Workspace Catalog**:
   - **Frontend Applications table**: `App`, `Package`, `Type` (SSR Web vs SPA), `Local Dev` (`pnpm dev:*` + `:port`), `Purpose` (with production URL).
   - **Backend APIs table**: `App`, `Package`, `Runtime & Storage`, `Local Dev` (`pnpm dev:*` + `:port`), `Purpose`.
   - **Shared Packages table**: Every directory in `packages/*` and `packages/validators/*` with its `@niwa/*` name and role.
2. **Architecture**:
   - **Runtime Request & SSO Flow** ASCII diagram (every live custom domain → app → API → `auth-api` Service Binding).
   - **Workspace Dependency Map** ASCII diagram (Backend APIs, SSR Web apps, SPA apps → consumed `@niwa/*` packages).
   - **Repository Tree** (reflecting `apps/`, `packages/`, `packages/validators/`, `.agents/skills/`, `.github/workflows/deploy.yml`).
   - **Backend API Layered Architecture** & **Frontend Archetypes** summaries.
3. **Design System (`@niwa/ui`)**:
   - Live showcase link (`https://labs.hendrasadewa.com/demos/design-tokens`).
   - All exported subpaths (`tokens`, `styles/tokens.css`, `components`, `primitives`, `templates`, `hooks`, `utils`) and all active `data-brand` themes (`niwa`, `auth`, `preorder`, `toko`, etc.).
4. **Tech Stack**:
   - Keep major versions aligned with `pnpm-workspace.yaml` (`pnpm`, `Next.js`, `React`, `Vite`, `React Router`, `Hono`, `Drizzle`, `Zod`, `Tailwind CSS`, `Wrangler`).
5. **Onboarding & Local Development**:
   - `.dev.vars.example` and `.env.example` copy commands (only list files that actually exist!).
   - `db:migrate:local` commands for every D1-backed API.
   - `pnpm dev:*` commands with exact ports matching `package.json` and `wrangler.jsonc`.
   - Verification commands (`pnpm typecheck`, `pnpm build`, `pnpm -r --if-present lint`).
6. **Contributing Guidelines**:
   - Naming (`apps/<product>-api`, `apps/<product>-web`, `packages/validators/<product>`), layer isolation, `@niwa/ui` centralization, CI `paths-filter` sync, security/secrets hygiene, and pointer to `AGENTS.md` / `.agents/skills/`.

## 3. Per-App `README.md` Rules

- Keep `apps/<app>/README.md` concise and app-specific: purpose, local env vars (`.dev.vars.example` / `.env.example`), domain-specific commands/endpoints, and links back to root `README.md`.
- Do **not** duplicate monorepo-wide onboarding, pnpm catalog docs, or full architecture diagrams inside individual app READMEs.

## 4. Non-Negotiable Documentation Rules

1. **Zero stale or invented facts**: Every port, script name, `.env.example` path, and package name in `README.md` must exist in the repo right now.
2. **Parity with `AGENTS.md`**: Whenever adding/removing an app, package, or skill, update both `README.md` (human docs) and `AGENTS.md` (agent context) in the same change.
3. **No secrets or PII**: Never paste real tokens, private JWKs, production D1 IDs (unless already public in `wrangler.jsonc`), or customer data into any README.
4. **Preserve clean formatting**: Keep Markdown tables aligned, Table of Contents links valid, and ASCII diagrams readable at ~100 columns.

> Read [references/audit-checklist.md](./references/audit-checklist.md) for fast drift-detection shell commands and formatting snippets.

## 5. Verification Checklist

Before finishing any README update:
1. Run the drift-detection commands from [references/audit-checklist.md](./references/audit-checklist.md) to confirm every `apps/*`, `packages/*`, and `packages/validators/*` entry appears in `README.md`.
2. Confirm every `pnpm dev:*` and `cp ...example` command in Onboarding matches real scripts and files in the repo.
3. Confirm `README.md` and `AGENTS.md` agree on all apps, ports, packages, and brand themes.
