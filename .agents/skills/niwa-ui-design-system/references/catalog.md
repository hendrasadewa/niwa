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
- Types: `NiwaBrand` (`"niwa" | "auth" | "preorder" | "toko"`), `ColorSchemePreference`, `ResolvedColorScheme`
- Constants: `COLOR_SCHEME_STORAGE_KEY` (`"niwa:color-scheme"`), `COLOR_SCHEME_CHANGE_EVENT` (`"niwa:color-scheme-change"`)
- Swatches & metadata: `niwaCoreSwatches`, `authAccentSwatches`, `preorderAccentSwatches`, `tokoAccentSwatches`, `neutralSwatches`, `semanticTokens`, `brandThemes`
- Helpers: `getStoredColorScheme()`, `resolveColorScheme(pref, systemPrefersDark)`, `applyColorScheme(pref)`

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
