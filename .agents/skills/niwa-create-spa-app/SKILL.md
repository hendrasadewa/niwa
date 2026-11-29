---
name: niwa-create-spa-app
description: >-
  Step-by-step scaffolding guide for creating a new client-only SPA in the Niwa
  monorepo (Archetype B: Vite 8 + React Router v8 + Tailwind CSS v4 + @niwa/ui
  on Cloudflare Static Assets with single-page-application fallback and
  public/_headers security headers). Use this skill whenever creating a new
  client-side portal, tool, or experiment SPA (apps/<name>) in niwa.
---

# Create a Niwa SPA App (Vite 8 + React Router v8 + Cloudflare Static Assets)

Use this skill whenever scaffolding a new **Archetype B (SPA)** client-only app in `apps/<app>` (like `apps/auth-web` or `apps/labs`). For SEO/SSR product web apps, use `niwa-create-ssr-app` instead.

## 1. Prerequisites & Naming

- **Directory**: `apps/<app>`
- **Package name**: `@niwa/<app>`
- **Cloudflare Worker**: `niwa-<app>`
- **Custom domain**: `<app>.hendrasadewa.com`
- **Dev port**: Pick an unused port (`3006+` or `5174+`; currently taken: `3000–3005`, `5173` labs).
- **TypeScript catalog**: Vite 8 apps use `"typescript": "catalog:vite"` (from root `pnpm-workspace.yaml` `catalogs.vite`), **not** `"catalog:"`.

## 2. Target Directory Skeleton

```text
apps/<app>/
├── index.html                # Google Fonts, data-brand, color-scheme init script, favicon links
├── package.json              # "type": "module", "catalog:" deps, "typescript": "catalog:vite"
├── tsconfig.json             # Project references → tsconfig.app.json + tsconfig.node.json
├── tsconfig.app.json         # Extends ../../tsconfig.base.json, types: ["vite/client"]
├── tsconfig.node.json        # Node/Vite config typing
├── vite.config.ts            # @vitejs/plugin-react + @tailwindcss/vite + fixed port
├── wrangler.jsonc            # assets: { directory: "dist", not_found_handling: "single-page-application" }
├── public/
│   ├── _headers              # Cloudflare Static Assets HTTP security headers
│   ├── favicon.ico           # Copy from packages/ui/src/assets/favicon.ico
│   ├── favicon.png           # Copy from packages/ui/src/assets/favicon.png
│   └── apple-touch-icon.png  # Copy from packages/ui/src/assets/apple-touch-icon.png
└── src/
    ├── index.css             # @import "tailwindcss"; @import "@niwa/ui/styles/tokens.css";
    ├── main.tsx              # createBrowserRouter + RouterProvider (react-router v8)
    ├── routes/               # Page route components built with @niwa/ui/templates
    ├── components/           # App-specific components ONLY (zero duplicated @niwa/ui primitives)
    └── lib/                  # Optional API client / SSO / local-first helpers
```

## 3. Step-by-Step Creation Workflow

Read [references/templates.md](./references/templates.md) for complete starter files.

1. **Scaffold root config files**:
   - Create `package.json` with `"type": "module"`, `"typescript": "catalog:vite"`, `"catalog:"` for shared deps, `"workspace:*"` for `@niwa/*` packages, and scripts `dev`, `build` (`tsc -b && vite build`), `typecheck` (`tsc -b --noEmit`), `preview`, `deploy` (`vite build && wrangler deploy`).
   - Create `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, and `wrangler.jsonc` (`not_found_handling: "single-page-application"`).
2. **Add static assets & HTTP security headers**:
   - Copy `packages/ui/src/assets/{favicon.ico,favicon.png,apple-touch-icon.png}` into `public/`.
   - Create `public/_headers` with `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.
3. **Create HTML & SPA entrypoint**:
   - Create `index.html` with `data-brand`, inline color-scheme init script (`niwa:color-scheme`), Google Fonts (`Playfair Display` + `Open Sans`), and favicon links.
   - Create `src/index.css` (`@import "tailwindcss";` + `@import "@niwa/ui/styles/tokens.css";`).
   - Create `src/main.tsx` using `createBrowserRouter` + `RouterProvider` from `react-router` and compose pages using `@niwa/ui/templates` (`AppShell`, `WorkbenchShell`, `SidebarShell`, etc.).
4. **Wire monorepo & CI**:
   - Add `dev:<app>` and `deploy:<app>` to root `package.json`.
   - Add `<app>` to `.github/workflows/deploy.yml` (`workflow_dispatch`, `changes.outputs`, `dorny/paths-filter` including every consumed `packages/*`, and `deploy-<app>` job with `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and any `VITE_*` build env vars).
   - Register the app in root `AGENTS.md` under Frontend Archetype B.

## 4. Verification Checklist

1. Run `pnpm install` at repo root.
2. Run `pnpm --filter @niwa/<app> typecheck`.
3. Run `pnpm --filter @niwa/<app> build` and confirm `dist/` compiles cleanly.
4. Confirm `public/_headers` is present, `wrangler.jsonc` has `not_found_handling: "single-page-application"`, and `package.json` uses `"typescript": "catalog:vite"`.
