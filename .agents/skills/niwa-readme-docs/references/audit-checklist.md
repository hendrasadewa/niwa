# Niwa README Audit & Drift-Detection Checklist

Run these quick read-only commands before editing `README.md` to catch any drift between the repo and documentation.

---

## 1. Fast Drift-Detection Commands

```bash
# List all apps, shared packages, validators, and workspace skills
ls -1 apps/ && echo "---" && ls -1 packages/ && echo "---" && ls -1 packages/validators/ && echo "---" && ls -1 .agents/skills/

# Check all root dev/deploy scripts
node -e 'console.log(JSON.stringify(require("./package.json").scripts, null, 2))'

# Verify which .env.example / .dev.vars.example files actually exist
find apps -maxdepth 2 \( -name ".env.example" -o -name ".dev.vars.example" \) | sort

# Check all per-app dev ports in wrangler.jsonc and package.json
grep -rn '"port"' apps/*/wrangler.jsonc apps/*/vite.config.ts
grep -rn '"dev":' apps/*/package.json
```

---

## 2. Section-by-Section Sync Checklist

- [ ] **Frontend Applications table**: Every `apps/*-web*`, `apps/web`, `apps/labs` listed with package name, archetype (SSR Web vs SPA), `pnpm dev:*` + `:port`, and production URL.
- [ ] **Backend APIs table**: Every `apps/*-api` listed with package name, storage (`D1`, `D1 + R2`), `pnpm dev:*` + `:port`, and purpose.
- [ ] **Shared Packages table**: Every `packages/*` and `packages/validators/*` listed with `@niwa/*` name and role.
- [ ] **Runtime Request & SSO Flow**: Includes every live subdomain and Service Binding to `auth-api`.
- [ ] **Workspace Dependency Map**: Matches `dorny/paths-filter` in `.github/workflows/deploy.yml`.
- [ ] **Repository Tree**: Includes all `apps/*`, `packages/*`, `packages/validators/*`, and `.agents/skills/`.
- [ ] **Design System (`@niwa/ui`)**: Lists all exported subpaths (`tokens`, `components`, `primitives`, `templates`, `hooks`, `utils`) and all `NiwaBrand` themes from `packages/ui/src/tokens/index.ts`.
- [ ] **Onboarding**: Only references `.dev.vars.example` / `.env.example` files that actually exist, lists `db:migrate:local` for every D1 API, and lists all `pnpm dev:*` commands with exact ports.
- [ ] **Parity with `AGENTS.md`**: Both files list the exact same apps, ports, packages, and conventions.
