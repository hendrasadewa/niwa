# Changelog

All notable changes to `@niwa/ui` are documented in this file.

This package follows [Semantic Versioning](https://semver.org/):
- **Patch**: Bug fixes, accessibility improvements, internal refactors with no API or visual token changes.
- **Minor**: Additive tokens, additive components/patterns/templates, or non-breaking prop/variant aliases.
- **Major (Breaking)**: Renaming or removing any CSS custom property, Tailwind theme token, subpath export, or component prop/variant, or changing a token's visual hex output without opt-in.

## [Unreleased]

### Added
- **Single source of truth for tokens**: `src/tokens/tokens.json` + zero-dependency generator (`scripts/generate-tokens-css.mjs` with `--check`) emitting `src/styles/tokens.css` (concatenating hand-authored `src/styles/controls.css`). TypeScript metadata in `@niwa/ui/tokens` is derived directly from `tokens.json`.
- **Complete 4-brand token metadata**: Documented `toko` (Aizome Indigo), status tokens, on-colors, `--primary-hover`, `--ring`, motion tokens, spacing scale, dark-mode surface-stepping rules, and the explicit `brandOverrideContract`.
- **`@niwa/ui/patterns` subpath export**: Dedicated entrypoint for app-flavored composites (`BottomNav`, `ChatThread`, `ChatBubble`, `ChatDateDivider`, `ChatComposer`) with non-breaking re-exports preserved in `@niwa/ui/components`.
- **Automated quality gates (`pnpm --filter @niwa/ui test`)**:
  - `tokens:check` — Verifies `tokens.css` matches `tokens.json` + `controls.css` + `motion.css`.
  - `check:contrast` — Verifies WCAG AA contrast across all 4 brands × 2 schemes (64 semantic pairs).
  - `check:hex` — Ensures `components`, `patterns`, `primitives`, and `templates` contain zero raw hex literals or `--niwa-*` primitive references.
  - `spring-solver.test.mjs` — Node `node:test` unit suite verifying closed-form damped harmonic oscillator compilation (`linear()` output, settling durations, underdamped spatial vs. critically damped effects, and JS/TS parity).
- **CSS `linear()` Expressive Spring Motion system (zero new dependencies)**:
  - Added `scales.motionSchemes` (`expressive` default on `:root`, plus `[data-motion="expressive"]` and `[data-motion="standard"]`) in `tokens.json`, compiled deterministically by `scripts/spring-solver.mjs` + `scripts/generate-tokens-css.mjs` into `--spring-{fast|default|slow}-{spatial|effects}-{duration|ease}`, Tailwind v4 `@theme inline` `--ease-spring-*` bridges, and `@media (prefers-reduced-motion: reduce)` overrides (keeping `--duration-fast`, `--duration-normal`, and `--ease-calm` intact).
  - Exported `NiwaMotionScheme`, `MotionSpringName`, `MotionSpringCategory`, `MotionSpringSpec`, `motionSchemes`, `MOTION_SCHEME_STORAGE_KEY`, `MOTION_SCHEME_CHANGE_EVENT`, `getStoredMotionScheme()`, `applyMotionScheme()`, and pure TS spring curve helpers (`spring-math.ts`) from `@niwa/ui/tokens`.
  - Added `src/styles/motion.css` (concatenated into `tokens.css`) providing Radix overlay keyframes (`niwa-overlay-in/out`, `niwa-dialog-in/out`, `niwa-popover-in/out`, `niwa-toast-in/out`, `niwa-toast-swipe-out`), staggered `.niwa-reveal`, `.niwa-skeleton-sheen`, `.niwa-icon-swap`, `.niwa-badge-pop`, `.niwa-btn-motion`, `.niwa-card-interactive`, `.niwa-progress-fill`, `.niwa-select-chevron`, and `::view-transition-*` root crossfade timing with reduced-motion non-translating fade fallbacks.
  - Added `interactive?: boolean` prop (default `false`) to `Card` (`@niwa/ui/components`).
  - Added an interactive Motion Playground in `apps/labs` (`/demos/design-tokens/foundations/motion`) featuring a live `Expressive`/`Standard` switcher, 2×3 Spring Matrix with inline SVG curve plots, `0.25× Slow-Mo` & `Reduced Motion` preview toggles, and a live component/overlay sandbox.
  - Adopted `data-motion="standard"` in utilitarian/admin surfaces (`apps/auth-web`, `apps/open-po-webapp` `/seller`, `apps/toko-web` `/admin` with portal root sync/cleanup) and documented the `data-motion` contract and 6 spring tokens in `.agents/skills/niwa-ui-design-system/`.

### Changed
- **`Alert`**: Added `"danger"` to `AlertVariant` (keeping `"error"` as a non-breaking alias) and replaced Unicode/text icon glyphs with `lucide-react` icons inheriting status foreground colors (`> 6:1` contrast on soft surfaces).
- **`Skeleton`**: Replaced `motion-safe:animate-pulse` with `.niwa-skeleton-sheen` token-based shimmer gradient (disabled under `prefers-reduced-motion: reduce`).
- **Radix Primitives (`Dialog`, `DropdownMenu`, `Select`, `Toast`)**: Replaced generic CSS transitions with spring-driven `motion.css` keyframes (`niwa-dialog-*`, `niwa-popover-*`, `niwa-toast-*` with swipe-safe precedence) and added rotating chevron feedback to `SelectTrigger`.
- **Tactile Controls & Navigation (`Switch`, `Checkbox`, `Button`, `ColorSchemeToggle`, `Progress`, `BottomNav`, `PillNav`)**:
  - Updated `.niwa-switch` (active thumb stretch + `fast-spatial` snap) and `.niwa-checkbox` (`fast-spatial` check bloom, `fast-effects` uncheck collapse to avoid negative scale overshoot).
  - Added `fast-spatial` press/hover micro-interactions to `Button` (both `@niwa/ui/components` and `@niwa/ui/primitives`), `BottomNav` (plus `niwa-badge-pop`), `PillNav`, and `slow-spatial` fill transitions to `Progress`.
  - Upgraded `ColorSchemeToggle` with a `fast-spatial` icon swap (`.niwa-icon-swap`) and progressive `document.startViewTransition()` crossfade guarded by `prefers-reduced-motion: reduce`.
