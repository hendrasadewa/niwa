---
name: niwa-create-ui-component
description: >-
  Step-by-step workflow and templates for building new UI components with @niwa/ui
  (both shared components/patterns/primitives/templates in packages/ui and
  app-specific UI composed from @niwa/ui in apps/*). Enforces semantic Tailwind v4
  tokens, semantic variants, Lucide icons, accessibility, reduced-motion guards,
  labs docs registration, and @niwa/ui quality gates.
---

# Creating UI Components with `@niwa/ui`

Use this skill whenever creating a new UI component — either a **shared piece in `packages/ui`** or an **app-specific component in `apps/<app>/src/`** built on `@niwa/ui`.

---

## 1. Decide Where the Component Lives

1. **Check existing exports first**: Read `packages/ui/src/{components,patterns,primitives,templates}/index.ts` (or `.agents/skills/niwa-ui-design-system/references/catalog.md`) so you never duplicate an existing component.
2. **Apply the 2+-app rule**:
   - **Shared in `packages/ui`**: Reusable across 2+ apps (or a general-purpose primitive/layout). Never copy shadcn `components/ui/*` into an app.
   - **App-local in `apps/<app>/src/components/`**: Domain-specific UI (e.g. a checkout summary or book scanner viewport) — compose it from `@niwa/ui/{templates,components,patterns,primitives}` and semantic token classes.

### Choosing the `@niwa/ui` Layer (for Shared Pieces)

| Layer | Subpath | Put here when… |
| :--- | :--- | :--- |
| **Components** | `@niwa/ui/components` | Lightweight, zero-Radix controls & composites (`Button`, `TextInput`, `Badge`, `Card`, `Alert`, `DataTable`, `EmptyState`, …). |
| **Patterns** | `@niwa/ui/patterns` | App-flavored interactive composites (`BottomNav`, `ChatThread`, `ChatBubble`, `ChatComposer`, …). |
| **Primitives** | `@niwa/ui/primitives` | Radix UI, `class-variance-authority`, or `react-hook-form` compound widgets (`Dialog`, `DropdownMenu`, `Select`, `Form`, `Toast`, …). |
| **Templates** | `@niwa/ui/templates` | Universal page shells and structural layouts (`AppShell`, `SidebarShell`, `WorkbenchShell`, `HeroSection`, `SettingsLayout`, …). |

---

## 2. Non-Negotiable Authoring Rules

1. **Semantic tokens only** (enforced by `pnpm --filter @niwa/ui check:hex`):
   - Use semantic Tailwind v4 classes: `bg-background`, `bg-surface`, `bg-surface-muted`, `bg-surface-subtle`, `text-foreground`, `text-muted-foreground`, `border-border`, `border-border-strong`, `bg-primary`, `hover:bg-primary-hover`, `text-primary-foreground`, `bg-primary-soft`, `text-primary-soft-foreground`, `outline-ring`, and status tokens (`*-success*`, `*-warning*`, `*-danger*`, `*-info*`).
   - Use token radii (`rounded-[var(--radius-md)]`, `rounded-[var(--radius-xl)]`, `rounded-full`) and elevation (`shadow-[var(--shadow-card)]`, `shadow-[var(--shadow-elevated)]`, `shadow-[var(--shadow-inset)]`).
   - **Never** write raw hex literals (`#...`), Tailwind default palette colors (`bg-red-500`, `text-gray-600`), or primitive `--niwa-*` vars inside components.
2. **Semantic variants only**:
   - Actions: `"primary" | "secondary" | "soft" | "ghost" | "danger"`.
   - Status / feedback: `"neutral" | "primary" | "success" | "warning" | "danger" | "info"`.
   - Keep domain labels (`Active`, `Revoked`, `Pending`, `Paid`) in the consuming app, mapped to semantic variants.
3. **Icons & typography**:
   - Use `lucide-react` icons with `aria-hidden="true"`. **Never** use Unicode glyphs (`✓`, `✕`, `⚠`, `⌂`, `⚙`, etc.) as UI icons.
   - Use `font-serif` (Playfair Display) for headings and `font-sans` (Open Sans) for UI/body copy. Add `tabular-nums` on counts, percentages, prices, and table columns.
4. **Accessibility & dark mode**:
   - Interactive controls must include `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`, `disabled:opacity-50 disabled:cursor-not-allowed`, and ≥ 44px (`min-h-11`) touch targets on mobile.
   - Guard animations with `motion-safe:` (e.g. `motion-safe:animate-pulse`, `motion-safe:transition-transform`).
   - Remember dark-mode elevation relies on surface stepping (`bg-background` → `bg-surface` → `bg-surface-muted`) + `border-border`, not shadows alone.
   - Brand accents (`auth` Terracotta, `preorder` Waterlily) sit close to `danger` — never communicate errors by color alone; pair `--danger-*` with an icon, `role="alert"`, and explicit copy.

---

## 3. Canonical Component Template (`packages/ui/src/components/<name>.tsx`)

```tsx
import type { HTMLAttributes } from "react";
import { cn } from "../utils/cn";

export type MyComponentVariant = "default" | "soft" | "danger";

export interface MyComponentProps extends HTMLAttributes<HTMLDivElement> {
  variant?: MyComponentVariant;
}

const variantClasses: Record<MyComponentVariant, string> = {
  default: "border-border bg-surface text-foreground",
  soft: "border-border bg-primary-soft text-primary-soft-foreground",
  danger: "border-danger-border bg-danger-soft text-danger-foreground",
};

export function MyComponent({
  variant = "default",
  className,
  ...props
}: MyComponentProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-xl)] border p-4 shadow-[var(--shadow-card)]",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
```

- Add `"use client";` at line 1 **only** if the component uses React hooks or browser APIs (required for Next.js App Router consumers).
- In app-local components (`apps/<app>/src/components/`), import `cn` from `@niwa/ui/utils` and compose `@niwa/ui/*` primitives directly.

---

## 4. Wiring a New Shared Component in `packages/ui`

1. **Export**: Add the component and its prop/variant types to `packages/ui/src/<layer>/index.ts`.
2. **Tokens (only if 2+ apps need a new token)**:
   - Edit `packages/ui/src/tokens/tokens.json` (never edit `tokens.css` directly).
   - Run `pnpm --filter @niwa/ui tokens:generate`.
3. **Document in `apps/labs` docs site**:
   - Add a live preview rendering the **real** `@niwa/ui` component in `apps/labs/src/routes/design-tokens/_components/component-previews.tsx`.
   - Register the component doc entry (purpose, when to use / not to use, states, props, a11y notes, apps using it) in `apps/labs/src/routes/design-tokens/_data/component-registry.ts`.
4. **Changelog**: Record the addition (or any breaking rename/removal) in `packages/ui/CHANGELOG.md`.

---

## 5. Verification Checklist

Before finishing:
1. Run `pnpm --filter @niwa/ui test` (runs `tokens:check`, `check:contrast` across all 4 brands × 2 schemes, and `check:hex`).
2. Run `pnpm --filter @niwa/ui typecheck`.
3. Run `pnpm --filter @niwa/labs typecheck` and `pnpm --filter @niwa/labs build` (if docs were updated), plus `pnpm --filter @niwa/<app> typecheck` for any modified consumer app.
4. Confirm the component renders cleanly in **light & dark** mode and across all **4 brands** (`niwa`, `auth`, `preorder`, `toko`).
