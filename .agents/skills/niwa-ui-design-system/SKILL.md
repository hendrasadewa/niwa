---
name: niwa-ui-design-system
description: >-
  Canonical @niwa/ui design system, Tailwind CSS v4 tokens, brand themes,
  zero-Radix components, Radix primitives, universal layout templates, and
  apps/labs showcase conventions across all Niwa frontends. Use this skill
  whenever building UI, theming an app, adding shared components/templates,
  or updating design tokens so every app stays visually consistent with zero
  duplicated UI boilerplate.
---

# Niwa UI Design System (`@niwa/ui` + Tailwind CSS v4)

All Niwa web apps share a single source-TypeScript UI library in `packages/ui` (`@niwa/ui`) built on **Tailwind CSS v4** and a calm botanical design language with per-app brand overrides.

## 1. Fast Context Lookup Map (Minimize Round-Trips)

| What you need | Exact path |
| :--- | :--- |
| Package entrypoints & exports | `packages/ui/package.json` |
| CSS design tokens, brand overrides, dark mode, spring motion | `packages/ui/src/styles/tokens.css` (`@niwa/ui/styles/tokens.css`) |
| Hand-authored motion keyframes & utilities | `packages/ui/src/styles/motion.css` (concatenated into `tokens.css`) |
| Typed token metadata, color-scheme & motion helpers | `packages/ui/src/tokens/index.ts` (`@niwa/ui/tokens`) |
| Zero-Radix core UI components | `packages/ui/src/components/index.ts` (`@niwa/ui/components`) |
| App-flavored interactive patterns (`BottomNav`, `Chat*`) | `packages/ui/src/patterns/index.ts` (`@niwa/ui/patterns`) |
| Radix UI / compound interactive primitives | `packages/ui/src/primitives/index.ts` (`@niwa/ui/primitives`) |
| Universal page & app shell templates | `packages/ui/src/templates/index.ts` (`@niwa/ui/templates`) |
| Shared React hooks (`useToast`, `toast`) | `packages/ui/src/hooks/index.ts` (`@niwa/ui/hooks`) |
| `cn()` utility (`clsx` + `tailwind-merge`) | `packages/ui/src/utils/index.ts` (`@niwa/ui/utils`) |
| Universal Niwa favicon & touch icons | `packages/ui/src/assets/` (`favicon.ico`, `favicon.png`, `apple-touch-icon.png`) |
| Interactive design-token & component showcase | `apps/labs/src/routes/design-tokens/` |

## 2. Layer Architecture (Choose the Right Entrypoint)

1. **`@niwa/ui/templates`** — Start here for page/app structure:
   - App shells (`AppShell`, `SidebarShell`, `WorkbenchShell`, `AppHeader`, `AppFooter`, `ToolHeader`, `UserMenu`)
   - Navigation (`PillNav`, `SidebarNav`, `BackLink`, `BrandLockup`)
   - Standard views (`HeroSection`, `AuthCardLayout`, `AuthGateCard`, `OnboardingCard`, `DetailSplitLayout`, `SettingsLayout`, `AppearanceCard`, `FilterToolbar`, `ResourceListCard`, `StatCard`/`StatGrid`)
2. **`@niwa/ui/components`** — Prefer for lightweight, zero-Radix UI:
   - `Alert`, `Badge`, `BottomNav`, `Button`, `Card`, `Chat*`, `Checkbox`, `CodeTextarea`, `ColorSchemeToggle`, `DataTable`, `Divider`, `EmptyState`, `FormField`, `PageHeader`, `Progress`, `SelectInput`, `Skeleton`, `Spinner`/`FullPageLoader`, `Switch`, `TextInput`/`PasswordInput`, `TextArea`.
3. **`@niwa/ui/primitives`** — Use when you need accessible Radix UI or `react-hook-form` compound widgets:
   - `Dialog`, `DropdownMenu`, `Select`, `Form` (`FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`), `Table`, `Toast`/`Toaster`, plus Radix-compatible `Button`, `Badge`, `Card`, `Input`, `Label`, `Textarea`.
4. **`@niwa/ui/tokens`** & **`@niwa/ui/styles/tokens.css`** — Semantic colors, brand palettes, 6 CSS `linear()` spring motion tokens (`expressive` & `standard`), and `getStoredColorScheme` / `resolveColorScheme` / `applyColorScheme` / `getStoredMotionScheme` / `applyMotionScheme`.

> Read [references/catalog.md](./references/catalog.md) for the full export inventory, brand palette table, spring motion token specs, and copy-pasteable CSS/theming setup.

## 3. Non-Negotiable UI Rules

1. **Zero duplicated `components/ui/*` inside apps**:
   - Never copy shadcn/Radix files into `apps/<app>/src/components/ui/`.
   - If a reusable primitive, component, or layout shell is missing, add it to `packages/ui/src/<layer>/` and export it from that layer's `index.ts`.
2. **Tailwind CSS v4 only**:
   - Every frontend stylesheet starts with:
     ```css
     @import "tailwindcss";
     @import "@niwa/ui/styles/tokens.css";
     ```
   - Never introduce legacy Tailwind v3 `tailwind.config.*` files.
   - Use semantic token classes (`bg-background`, `bg-surface`, `text-foreground`, `text-muted-foreground`, `border-border`, `bg-primary`, etc.) instead of hard-coded hex values so light/dark and brand themes work automatically.
3. **Brand themes via `data-brand`**:
   - Default (`niwa` — Botanical Sage `#6B7F6E`): used by `web`, `pustaka-web`, `blog-web`, `labs`.
   - `data-brand="auth"` (Terracotta `#B85535`): `auth-web`.
   - `data-brand="preorder"` (Waterlily Pink `#D48C9E`): `open-po-webapp`.
   - `data-brand="toko"` (Aizome Indigo `#587496`): `toko-web`.
   - Apply `data-brand="<brand>"` on `<html>` (or a scoped container for previews).
4. **Spring motion schemes via `data-motion` (Spatial vs. Effects)**:
   - `:root` defaults to **`expressive`** (warm botanical bounce on spatial transforms) for consumer, storefront, and editorial apps (`web`, `pustaka-web`, `blog-web`, `labs`, and storefront routes of `open-po-webapp` & `toko-web`).
   - Apply **`data-motion="standard"`** (crisp, minimal-overshoot spatial springs) for utilitarian/auth/seller-admin surfaces (`apps/auth-web` on `<html>`, `apps/open-po-webapp` `/seller/*`, and `apps/toko-web` `/admin/*`).
   - **Portal caveat**: Because Radix `Dialog`, `DropdownMenu`, `Select`, and root `<Toaster />` portal to `document.body`, route-scoped `"standard"` layouts (`/seller`, `/admin`) must also sync `document.documentElement.setAttribute("data-motion", "standard")` inside an unconditional `useEffect` (with `removeAttribute("data-motion")` cleanup on unmount), alongside `data-motion="standard"` on their SSR wrapper/early returns.
   - **6 spring tokens** compiled to CSS `linear(...)` (`--spring-{fast|default|slow}-{spatial|effects}-{duration|ease}`) with Tailwind `@theme inline` bridges (`--ease-spring-{fast|default|slow}-{spatial|effects}`). Keep legacy `--duration-fast`, `--duration-normal`, and `--ease-calm` intact.
   - **Spatial vs. Effects split**: Use **spatial** springs (`fastSpatial`, `defaultSpatial`, `slowSpatial`) strictly for position, scale, rotation, and layout movement; use critically damped **effects** springs (`fastEffects`, `defaultEffects`, `slowEffects`, zero overshoot) for opacity, colors, borders, shadows, overlay backdrops, and collapsing states (e.g. checkbox uncheck).
   - **Motion utilities & props**: Use `.niwa-reveal` (with `--stagger-index` `0..8` × `40ms`), `.niwa-skeleton-sheen`, and `Card` `interactive` (`interactive?: boolean`, default `false`) instead of hand-rolled keyframe hex/timing hacks.
   - **`prefers-reduced-motion: reduce`**: Automatically collapses spatial bounce to fast non-translating opacity fades (`120ms`/`150ms` `ease-out` with non-zero durations so Radix unmounts deterministically), disables `.niwa-skeleton-sheen`, and skips `document.startViewTransition()` in `ColorSchemeToggle`.
5. **Consistent chrome & UX conventions**:
   - `ColorSchemeToggle` defaults to icon-only mode; avoid verbose segmented text pickers in headers.
   - Use `BottomNav` (from `@niwa/ui/components`) for primary mobile navigation in consumer/workspace apps instead of hidden hamburger menus.
   - Use the universal Niwa favicon assets from `packages/ui/src/assets/` across all web apps.
6. **Keep the `labs` showcase & CI in sync**:
   - When adding a new brand theme, component, or template to `packages/ui`, add a corresponding example in `apps/labs/src/routes/design-tokens/`.
   - Because `packages/ui` is consumed as source TypeScript, any change to `packages/ui/**` triggers dependent web deployments via `.github/workflows/deploy.yml`.

## 4. Workflow: Adding or Updating a Shared UI Piece

1. **Check existing catalog**: Read [references/catalog.md](./references/catalog.md) to confirm it does not already exist in `templates`, `components`, or `primitives`.
2. **Choose the right layer**:
   - Layout/page composition → `packages/ui/src/templates/<name>.tsx`
   - Zero-Radix reusable control → `packages/ui/src/components/<name>.tsx`
   - Radix UI / form-bound primitive → `packages/ui/src/primitives/<name>.tsx`
3. **Use semantic tokens & `cn()`**: Import `cn` from `../utils` and style with semantic Tailwind v4 tokens from `tokens.css`.
4. **Export cleanly**: Export component and props types from `packages/ui/src/<layer>/index.ts` (and verify `packages/ui/package.json` `exports` if adding a new subpath).
5. **Catalog dependencies**: Add any new third-party UI dependency to root `pnpm-workspace.yaml` `catalog:` and reference it as `"catalog:"` in `packages/ui/package.json`.
6. **Showcase**: Add or update the demo in `apps/labs/src/routes/design-tokens/`.

## 5. Contribution & Governance Rules

1. **Two-app rule for new tokens**: Add a new semantic token to `packages/ui/src/tokens/tokens.json` only when **2+ apps** need it; run `pnpm --filter @niwa/ui tokens:generate` to regenerate `tokens.css`.
2. **Breaking-change discipline**: Renaming or removing any CSS variable, Tailwind token, subpath export, or component prop/variant is a **breaking change** — record it in `packages/ui/CHANGELOG.md` and bump semver accordingly.
3. **Never change hex output silently**: Keep visual hex values stable unless explicitly approved.

## 6. Verification Checklist

Before finishing any `@niwa/ui` or frontend UI task:
1. Run `pnpm --filter @niwa/ui test` (verifies `tokens.css` freshness, WCAG AA contrast across all 4 brands × 2 schemes, and zero raw hex / `--niwa-*` references in components).
2. Run `pnpm --filter @niwa/ui typecheck`.
3. Run `pnpm --filter @niwa/<app> typecheck` for every modified consumer app.
4. Confirm no app-local `components/ui/*` duplicates were introduced and no hard-coded light-only colors break dark mode.
5. Confirm `ColorSchemeToggle`, brand `data-brand` attribute, and mobile `BottomNav` / responsive spacing work cleanly in both light and dark themes.
