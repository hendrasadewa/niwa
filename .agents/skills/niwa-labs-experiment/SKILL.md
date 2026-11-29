---
name: niwa-labs-experiment
description: >-
  Conventions and templates for adding local-first browser experiments
  (@niwa/sqlite-wasm, OPFS, Web Workers, lazy routes, Cloudflare 25 MiB asset
  limits) and updating the @niwa/ui design-token showcase inside apps/labs
  (Vite 8 + React Router v8 on Cloudflare Static Assets). Use this skill
  whenever building a new demo/prototype in apps/labs or updating the design
  system showcase.
---

# Niwa Labs & Local-First Experiments (`apps/labs`)

`apps/labs` (`@niwa/labs`, `https://labs.hendrasadewa.com`, dev port `5173`) is Niwa's client-only workshop for browser-native experiments, local-first WASM tools, and the live `@niwa/ui` design-system showcase.

## 1. Fast Context Lookup Map (Minimize Round-Trips)

| What you need | Exact path |
| :--- | :--- |
| Router registration (`/demos/<slug>`) | `apps/labs/src/main.tsx` |
| Landing page & `LAB_DEMOS` card registry | `apps/labs/src/routes/home.tsx` |
| `@niwa/ui` design-token & component showcase | `apps/labs/src/routes/design-tokens/` |
| Existing demo routes | `apps/labs/src/routes/{sqlite-demo,book-scanner,wa-chat-analyzer}/` |
| Complex local-first feature modules & workers | `apps/labs/src/features/{sqlite,wa-chat-analyzer}/` |
| Vite config (COOP/COEP, WASM exclusions, ES workers) | `apps/labs/vite.config.ts` |
| Production COOP/COEP & security headers | `apps/labs/public/_headers` |
| Shared SQLite WASM (OPFS) Web Worker & RPC client | `packages/sqlite-wasm/src/{client,worker,types}.ts` (`@niwa/sqlite-wasm`) |

## 2. Non-Negotiable `apps/labs` Rules

1. **Lazy-load heavy experiments**:
   - Standard lightweight demos can be statically imported in `apps/labs/src/main.tsx`.
   - Heavy demos (ML models, WebLLM, large parsers, WASM runtimes) **must** use React Router v8 `lazy` + `HydrateFallback: FullPageLoader` (from `@niwa/ui/components`) so the home page stays fast.
2. **Preserve Cross-Origin Isolation (COOP/COEP)**:
   - OPFS SQLite WASM (`@niwa/sqlite-wasm`) requires `SharedArrayBuffer`, which requires:
     - `Cross-Origin-Opener-Policy: same-origin`
     - `Cross-Origin-Embedder-Policy: require-corp`
   - Never remove these headers from `apps/labs/vite.config.ts` (`server.headers` / `preview.headers`) or `apps/labs/public/_headers`.
   - Any external CDN asset (fonts, WASM, models) loaded inside `labs` must send CORS headers (`crossorigin="anonymous"`).
3. **Respect Cloudflare Static Assets' 25 MiB per-file limit**:
   - Never bundle oversized WASM binaries (>25 MiB, such as `ort-wasm*.wasm`) into `dist/assets/`. Exclude them via Vite `generateBundle` plugin (see `excludeOversizedOrtWasm()` in `apps/labs/vite.config.ts`) and load from a CORS-enabled CDN at runtime.
   - Keep `optimizeDeps: { exclude: ["@sqlite.org/sqlite-wasm"] }` and `worker: { format: "es" }` intact.
4. **Use `@niwa/sqlite-wasm` for local-first persistence**:
   - Import `createSqliteWorkerClient` from `@niwa/sqlite-wasm/client` (or `@niwa/sqlite-wasm`) and wire custom domain handlers on top of `@niwa/sqlite-wasm/worker` instead of re-implementing SQLite OPFS plumbing.
5. **Use `@niwa/ui` and keep the showcase in sync**:
   - Build demo chrome using `@niwa/ui/templates` (`AppShell`, `WorkbenchShell`, `ToolHeader`, `BackLink`) and `@niwa/ui/components` (`PageHeader`, `Card`, `Badge`, `DataTable`, `Chat*`, `ColorSchemeToggle`).
   - Whenever new tokens, brand themes, components, or templates are added to `packages/ui`, update `apps/labs/src/routes/design-tokens/` and the `LAB_DEMOS` description in `apps/labs/src/routes/home.tsx`.

## 3. Workflow: Adding a New Experiment

Read [references/patterns.md](./references/patterns.md) for starter templates, then follow this order:

1. **Create feature module (if stateful/WASM)**: Place Web Workers, parsers, or SQLite schemas in `apps/labs/src/features/<slug>/`.
2. **Create route**: Add `apps/labs/src/routes/<slug>/index.tsx` styled with `@niwa/ui` and semantic Tailwind v4 tokens.
3. **Register route**: Mount `/demos/<slug>` in `apps/labs/src/main.tsx` (use `lazy` + `HydrateFallback: FullPageLoader` for heavy bundles).
4. **Register landing card**: Add an entry to `LAB_DEMOS` in `apps/labs/src/routes/home.tsx` (title, badge, description, tags).
5. **Check CI filters**: If the experiment introduces a new workspace package dependency, add that `packages/<pkg>/**` glob under `labs:` in `.github/workflows/deploy.yml`.

## 4. Verification Checklist

1. Run `pnpm --filter @niwa/labs typecheck`.
2. Run `pnpm --filter @niwa/labs lint`.
3. Run `pnpm --filter @niwa/labs build`.
4. Confirm no generated file in `apps/labs/dist/assets/` exceeds 25 MiB (`ls -lh apps/labs/dist/assets/`).
5. Confirm `apps/labs/public/_headers` still preserves COOP/COEP and security headers.
