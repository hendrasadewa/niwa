# `@niwa/ui` Catalog & Setup Reference

Load this reference when checking exact exports, brand tokens, or wiring Tailwind CSS v4 + theming in a Niwa frontend.

---

## 1. Entrypoint Export Inventory

### `@niwa/ui/templates` (`packages/ui/src/templates/index.ts`)
- **Shells & Chrome**: `AppShell`, `AppHeader`, `AppFooter`, `SidebarShell`, `WorkbenchShell`, `ToolHeader`, `BrandLockup`, `UserMenu`, `containerMaxWidthClasses`
- **Navigation**: `PillNav`, `PillNavItem`, `pillNavItemClasses`, `SidebarNav`, `SidebarNavGroup`, `SidebarNavItem`, `sidebarNavItemClasses`, `BackLink`, `backLinkClasses`
- **Page & Section Patterns**: `HeroSection`, `AuthCardLayout`, `AuthGateCard`, `OnboardingCard`, `DetailSplitLayout`, `SettingsLayout`, `AppearanceCard`, `FilterToolbar`, `ResourceListCard`, `StatCard`, `StatGrid`

### `@niwa/ui/components` (`packages/ui/src/components/index.ts`)
- **Feedback & Status**: `Alert`, `Badge`, `EmptyState`, `Progress`, `Skeleton`, `Spinner`, `FullPageLoader`
- **Layout & Navigation**: `Card`, `Divider`, `PageHeader`
- **Inputs & Controls**: `Button`, `Checkbox`, `CodeTextarea`, `ColorSchemeToggle`, `FormField`, `SelectInput`, `Switch`, `TextInput`, `PasswordInput`, `TextArea`
- **Data**: `DataTable`

### `@niwa/ui/patterns` (`packages/ui/src/patterns/index.ts`)
- **Mobile Navigation**: `BottomNav`, `BottomNavItem`, `BottomNavItemContent`, `bottomNavItemClasses`
- **Chat**: `ChatBubble`, `ChatComposer`, `ChatDateDivider`, `ChatThread`
*(All `@niwa/ui/patterns` exports are also re-exported from `@niwa/ui/components` for backwards compatibility.)*

### `@niwa/ui/primitives` (`packages/ui/src/primitives/index.ts`)
- **Radix Compound Primitives**: `Dialog*`, `DropdownMenu*`, `Select*`, `Toast*`, `Toaster`
- **Form & Table**: `Form`, `FormControl`, `FormDescription`, `FormField`, `FormItem`, `FormLabel`, `FormMessage`, `useFormField`, `Table*`
- **Styled Primitives**: `Badge` (`badgeVariants`), `Button` (`buttonVariants`), `Card*`, `Input`, `Label`, `Textarea`, plus re-exported `Progress`, `Skeleton`

### `@niwa/ui/hooks` (`packages/ui/src/hooks/index.ts`)
- `useToast`, `toast`, `toastReducer`

### `@niwa/ui/utils` (`packages/ui/src/utils/index.ts`)
- `cn(...inputs)` (`clsx` + `tailwind-merge`)

### `@niwa/ui/tokens` (`packages/ui/src/tokens/index.ts`)
- Types: `NiwaBrand` (`"niwa" | "auth" | "preorder" | "toko"`), `NiwaMotionScheme` (`"expressive" | "standard"`), `MotionSpringName` (`"fastSpatial" | "defaultSpatial" | "slowSpatial" | "fastEffects" | "defaultEffects" | "slowEffects"`), `MotionSpringCategory` (`"spatial" | "effects"`), `MotionSpringSpec`, `SpringSamplePoint`, `SpringSolveResult`, `ColorSchemePreference`, `ResolvedColorScheme`
- Constants: `COLOR_SCHEME_STORAGE_KEY` (`"niwa:color-scheme"`), `COLOR_SCHEME_CHANGE_EVENT` (`"niwa:color-scheme-change"`), `MOTION_SCHEME_STORAGE_KEY` (`"niwa:motion-scheme"`), `MOTION_SCHEME_CHANGE_EVENT` (`"niwa:motion-scheme-change"`), `DEFAULT_SPRING_SAMPLES` (`41`)
- Swatches & metadata: `niwaCoreSwatches`, `authAccentSwatches`, `preorderAccentSwatches`, `tokoAccentSwatches`, `neutralSwatches`, `semanticTokens`, `brandThemes`, `motionTokens` (legacy `--duration-fast`, `--duration-normal`, `--ease-calm`), `motionSchemes`
- Helpers: `getStoredColorScheme()`, `resolveColorScheme(pref, systemPrefersDark)`, `applyColorScheme(pref)`, `getStoredMotionScheme()`, `applyMotionScheme(scheme)`, `evaluateSpring()`, `evaluateSpringState()`, `computeSettlingDurationMs()`, `sampleSpringCurve()`, `solveSpring()`

### `@niwa/ui/styles` Motion Utilities (`packages/ui/src/styles/motion.css`, concatenated into `tokens.css`)
- Keyframes: `niwa-overlay-in/out`, `niwa-dialog-in/out`, `niwa-popover-in/out`, `niwa-toast-in/out`, `niwa-toast-swipe-out`, `niwa-reveal-transform`, `niwa-reveal-fade`, `niwa-skeleton-sheen`, `niwa-icon-swap`, `niwa-badge-pop`
- Utility & component classes: `.niwa-reveal` (staggered via `--stagger-index`, clamped `0..8` × `40ms`), `.niwa-skeleton-sheen`, `.niwa-dialog-overlay`, `.niwa-dialog-content`, `.niwa-popover-content`, `.niwa-toast`, `.niwa-icon-swap`, `.niwa-badge-pop`, `.niwa-btn-motion`, `.niwa-card-interactive` (enabled via `Card` `interactive?: boolean`), `.niwa-progress-fill`, `.niwa-select-chevron`

### Universal Assets (`packages/ui/src/assets/`)
- `favicon.ico`, `favicon.png`, `apple-touch-icon.png`

---

## 2. Brand Themes & Accent Tokens

| Brand (`data-brand`) | Apps | Accent Name | Light Primary | Dark Primary |
| :--- | :--- | :--- | :--- | :--- |
| *(default / `niwa`)* | `web`, `pustaka-web`, `blog-web`, `labs` | Botanical Sage | `#556B59` | `#92AD96` |
| `auth` | `auth-web` | Terracotta | `#AD4D2E` | `#DE8262` |
| `preorder` | `open-po-webapp` | Waterlily Pink | `#A8546C` | `#E5A4B4` |
| `toko` | `toko-web` | Aizome Indigo | `#3E5673` | `#9AB6D6` |

Neutral surfaces:
- Light: Canvas `#F7F3EC`, Paper `#FCFBF8`, Ivory `#F4EFE8`, Parchment `#EBE5DA`, Ink `#1E2420`
- Dark: Night Canvas `#161816`, Night Card `#1E211E`, Night Mist `#F2EFE9`

---

## 3. Standard App Stylesheet Setup (Tailwind CSS v4)

```css
@import "tailwindcss";
@import "@niwa/ui/styles/tokens.css";
```

When using `packages/ui` inside Next.js or Vite with Tailwind CSS v4, ensure Tailwind scans `packages/ui/src` if not auto-detected:

```css
@import "tailwindcss";
@source "../../../packages/ui/src";
@import "@niwa/ui/styles/tokens.css";
```

---

## 4. Color-Scheme & Brand Setup on `<html>`

```tsx
<html lang="en" data-brand="toko" suppressHydrationWarning>
  <head>
    <meta name="color-scheme" content="light dark" />
  </head>
  <body className="min-h-screen bg-background text-foreground antialiased">
    {children}
  </body>
</html>
```

Use `ColorSchemeToggle` from `@niwa/ui/components` (icon-only by default) to let users switch between `system`, `light`, and `dark` using `applyColorScheme()` and `niwa:color-scheme` in `localStorage`.

---

## 5. Spring Motion System (`data-motion` & 6 Spring Tokens)

### Schemes & App Adoption
- **`:root` / `[data-motion="expressive"]`** (default): Underdamped botanical bounce on spatial springs — used by consumer storefronts and editorial surfaces (`web`, `pustaka-web`, `blog-web`, `labs`, and storefront routes of `open-po-webapp` & `toko-web`).
- **`[data-motion="standard"]`**: Crisp, near-zero-overshoot spatial springs — applied to utilitarian/auth/seller-admin views (`apps/auth-web` `<html>`, `apps/open-po-webapp` `/seller/*`, `apps/toko-web` `/admin/*`).
- **Portal scoping rule**: Because Radix overlays and `<Toaster />` portal to `document.body`, route-scoped layouts (like `/seller` and `/admin`) must pair `<div data-motion="standard">` / `<AppShell data-motion="standard">` (for SSR/first paint) with an unconditional `useEffect` setting `document.documentElement.setAttribute("data-motion", "standard")` and removing it on unmount.

### The 6 Spring Tokens & `@theme inline` Bridges
Each spring emits `--spring-{fast|default|slow}-{spatial|effects}-duration` and `-ease` (CSS `linear(...)`), bridged into Tailwind CSS v4 via `@theme inline` `--ease-spring-{fast|default|slow}-{spatial|effects}`:

| Token | Category | `@theme inline` Bridge | Expressive (`ζ`, `k`, `ms`) | Standard (`ζ`, `k`, `ms`) | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--spring-fast-spatial-*` | `spatial` | `--ease-spring-fast-spatial` | `0.70`, `800`, `364ms` | `0.90`, `1400`, `224ms` | Tactile taps, switch thumbs, checkbox check bloom, icon swaps |
| `--spring-default-spatial-*` | `spatial` | `--ease-spring-default-spatial` | `0.80`, `380`, `461ms` | `0.90`, `700`, `317ms` | Popovers, dropdowns, select menus, toasts, interactive cards, `.niwa-reveal` |
| `--spring-slow-spatial-*` | `spatial` | `--ease-spring-slow-spatial` | `0.82`, `200`, `636ms` | `0.90`, `300`, `484ms` | Dialogs, large sheets, progress bar fills |
| `--spring-fast-effects-*` | `effects` | `--ease-spring-fast-effects` | `1.00`, `3800`, `150ms` | `1.00`, `3800`, `150ms` | Button hover/active tint, switch track, checkbox uncheck, overlay exit |
| `--spring-default-effects-*` | `effects` | `--ease-spring-default-effects` | `1.00`, `1600`, `231ms` | `1.00`, `1600`, `231ms` | Overlay backdrop enter, card shadow/border, `::view-transition` crossfade |
| `--spring-slow-effects-*` | `effects` | `--ease-spring-slow-effects` | `1.00`, `800`, `327ms` | `1.00`, `800`, `327ms` | Large surface crossfades and ambient transitions |

- **Spatial vs. Effects rule**: Never apply underdamped `spatial` springs to color, opacity, or uncheck-collapse transitions; use critically damped (`damping: 1.0`) `effects` springs instead.
- **`prefers-reduced-motion: reduce`**: Overrides `--spring-fast-spatial-*` to `120ms ease-out` and `--spring-{default|slow}-spatial-*` to `150ms ease-out` across `:root, [data-motion="expressive"], [data-motion="standard"]`; `motion.css` collapses overlay/reveal/icon/badge transforms to non-translating fades with non-zero durations for deterministic Radix unmount, disables `.niwa-skeleton-sheen`, and disables `::view-transition-*` animations.
- **Backwards compatibility**: Legacy `--duration-fast` (`150ms`), `--duration-normal` (`220ms`), and `--ease-calm` remain unchanged.
