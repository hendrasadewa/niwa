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
  - `tokens:check` — Verifies `tokens.css` matches `tokens.json` + `controls.css`.
  - `check:contrast` — Verifies WCAG AA contrast across all 4 brands × 2 schemes (64 semantic pairs).
  - `check:hex` — Ensures `components`, `patterns`, `primitives`, and `templates` contain zero raw hex literals or `--niwa-*` primitive references.

### Changed
- **`Alert`**: Added `"danger"` to `AlertVariant` (keeping `"error"` as a non-breaking alias) and replaced Unicode/text icon glyphs with `lucide-react` icons inheriting status foreground colors (`> 6:1` contrast on soft surfaces).
- **`Skeleton`**: Guarded `animate-pulse` with `motion-safe:animate-pulse`.
