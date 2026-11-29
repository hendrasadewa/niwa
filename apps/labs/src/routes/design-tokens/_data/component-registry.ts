import type { ComponentType } from "react";
import {
  AlertPreview,
  BadgePreview,
  BottomNavPreview,
  ButtonPreview,
  CardPreview,
  ChatPreview,
  CheckboxSwitchPreview,
  ColorSchemeTogglePreview,
  DataTablePreview,
  DividerPreview,
  EmptyStatePreview,
  FormFieldPreview,
  InputsPreview,
  PageHeaderPreview,
  ProgressPreview,
  SpinnerSkeletonPreview,
} from "../_components/component-previews";

export type ComponentState =
  | "default"
  | "hover"
  | "focus"
  | "disabled"
  | "loading"
  | "error"
  | "empty"
  | "active";

export interface PropDoc {
  name: string;
  type: string;
  default?: string;
  description: string;
}

export interface ComponentDoc {
  slug: string;
  name: string;
  group: "components" | "patterns";
  exports: readonly string[];
  purpose: string;
  whenToUse: readonly string[];
  whenNotToUse: readonly string[];
  states: readonly ComponentState[];
  props: readonly PropDoc[];
  a11yNotes: readonly string[];
  /** Apps importing these exports from @niwa/ui/components (audited 2026-11-29). */
  apps: readonly string[];
  /** Optional note about the overlapping Radix/shadcn export in @niwa/ui/primitives. */
  primitiveCounterpart?: string;
  Preview: ComponentType;
}

export const componentDocs: readonly ComponentDoc[] = [
  {
    slug: "button",
    name: "Button",
    group: "components",
    exports: ["Button"],
    purpose: "Triggers an action. Pill-shaped and token-driven so every brand restyles it automatically.",
    whenToUse: [
      "Submitting forms, confirming dialogs, or starting an action.",
      "Use one primary button per view; pair it with secondary or ghost buttons.",
    ],
    whenNotToUse: [
      "Navigating between pages: render a link (or BackLink / PillNav) instead.",
      "Toggling a persistent setting: use Switch.",
    ],
    states: ["default", "hover", "focus", "disabled", "loading"],
    props: [
      { name: "variant", type: '"primary" | "secondary" | "soft" | "ghost" | "danger"', default: '"secondary"', description: "Visual emphasis." },
      { name: "size", type: '"xs" | "sm" | "md" | "lg"', default: '"sm"', description: "Padding and font size." },
      { name: "type", type: '"button" | "submit" | "reset"', default: '"button"', description: "Defaults to button to avoid accidental form submits." },
      { name: "...props", type: "ButtonHTMLAttributes", description: "Native button attributes (disabled, onClick, aria-*)." },
    ],
    a11yNotes: [
      "Focus-visible renders a 2px --ring outline with offset.",
      "Light-mode primary text contrast is ≥ 4.77:1 across all 4 brands.",
      "For loading, set disabled and aria-busy and keep a visible text label.",
    ],
    apps: ["auth-web", "labs"],
    primitiveCounterpart:
      "Button from @niwa/ui/primitives (shadcn variants: default, destructive, outline, secondary, ghost, link, plus asChild) is used by blog-web, open-po-webapp, pustaka-web, and toko-web.",
    Preview: ButtonPreview,
  },
  {
    slug: "inputs",
    name: "Text Inputs",
    group: "components",
    exports: ["TextInput", "PasswordInput", "SelectInput", "TextArea", "CodeTextarea"],
    purpose: "Native form controls with recessed surfaces, 44px touch targets, and invalid states.",
    whenToUse: [
      "Collecting free-form text, passwords, short choices, or code snippets.",
      "Wrap each control in FormField for its label, hint, and error.",
    ],
    whenNotToUse: [
      "Choosing from many searchable options: use Select from @niwa/ui/primitives.",
      "Binary settings: use Checkbox or Switch.",
    ],
    states: ["default", "focus", "disabled", "error"],
    props: [
      { name: "invalid", type: "boolean", default: "false", description: "Applies danger border and sets aria-invalid (TextInput, SelectInput, TextArea)." },
      { name: "mono", type: "boolean", default: "false", description: "Monospace text (TextArea)." },
      { name: "showLabel / hideLabel", type: "string", default: '"Show password" / "Hide password"', description: "Accessible labels for the unmask toggle (PasswordInput)." },
      { name: "...props", type: "Input / Select / TextArea HTML attributes", description: "Native attributes such as id, value, onChange, placeholder." },
    ],
    a11yNotes: [
      "Base font is 16px on mobile to prevent iOS zoom, 14px from sm up.",
      "Always pair with a visible label via FormField htmlFor/id.",
      "PasswordInput's toggle exposes aria-pressed and a descriptive aria-label.",
    ],
    apps: ["auth-web", "labs"],
    primitiveCounterpart:
      "Input, Textarea, Label, and Select from @niwa/ui/primitives are used by blog-web, open-po-webapp, pustaka-web, and toko-web.",
    Preview: InputsPreview,
  },
  {
    slug: "badge",
    name: "Badge",
    group: "components",
    exports: ["Badge"],
    purpose: "Compact status or metadata label using shared semantic status colors.",
    whenToUse: [
      "Showing status (success, warning, danger, info) or short metadata like versions and counts.",
    ],
    whenNotToUse: [
      "Interactive filters: use buttons or PillNav.",
      "Long sentences: use Alert.",
      "Domain-specific variants: map domain states to semantic variants inside the app.",
    ],
    states: ["default"],
    props: [
      { name: "variant", type: '"neutral" | "primary" | "success" | "warning" | "danger" | "info"', default: '"neutral"', description: "Semantic color." },
      { name: "dot", type: "boolean", default: "false", description: "Prepends a status dot." },
      { name: "mono", type: "boolean", default: "false", description: "Monospace text for versions and identifiers." },
    ],
    a11yNotes: [
      "Never rely on color alone: the label text must convey the status.",
      "The dot is aria-hidden.",
    ],
    apps: ["auth-web", "labs", "web"],
    primitiveCounterpart:
      "Badge from @niwa/ui/primitives (default, secondary, destructive, outline) is used by blog-web, open-po-webapp, pustaka-web, and toko-web.",
    Preview: BadgePreview,
  },
  {
    slug: "checkbox-switch",
    name: "Checkbox & Switch",
    group: "components",
    exports: ["Checkbox", "Switch"],
    purpose: "Native, token-styled binary controls backed by the .niwa-checkbox and .niwa-switch CSS primitives.",
    whenToUse: [
      "Checkbox: opt-ins and multi-select lists submitted with a form.",
      "Switch: settings that apply immediately.",
    ],
    whenNotToUse: [
      "Mutually exclusive choices: use radio buttons or a segmented PillNav.",
    ],
    states: ["default", "focus", "disabled", "active"],
    props: [
      { name: "label", type: "ReactNode", description: "Visible label, wired to the input." },
      { name: "description", type: "ReactNode", description: "Supporting text below the label." },
      { name: "card", type: "boolean", default: "false", description: "Bordered full-width hit area (Checkbox)." },
      { name: "monoLabel", type: "boolean", default: "false", description: "Monospace label (Checkbox)." },
      { name: "...props", type: "InputHTMLAttributes", description: "checked, onChange, disabled, name, etc." },
    ],
    a11yNotes: [
      "Both render native inputs; Switch sets role=\"switch\".",
      "Rows keep a 44px minimum touch target.",
      "Forced-colors mode maps to system Highlight colors.",
    ],
    apps: ["auth-web", "labs", "toko-web"],
    Preview: CheckboxSwitchPreview,
  },
  {
    slug: "progress",
    name: "Progress",
    group: "components",
    exports: ["Progress"],
    purpose: "Determinate progress bar on the shared --track surface.",
    whenToUse: ["Showing completion of a known quantity (reading progress, quota, uploads)."],
    whenNotToUse: ["Unknown durations: use Spinner or Skeleton."],
    states: ["default"],
    props: [
      { name: "value", type: "number | null", default: "0", description: "Current value, clamped between 0 and max." },
      { name: "max", type: "number", default: "100", description: "Maximum value." },
      { name: "...props", type: "HTMLAttributes<HTMLDivElement>", description: "Use aria-label or aria-labelledby." },
    ],
    a11yNotes: [
      "Renders role=\"progressbar\" with aria-valuenow, aria-valuemin, and aria-valuemax.",
      "Show the numeric value next to the bar using tabular-nums.",
    ],
    apps: ["labs", "open-po-webapp", "pustaka-web", "toko-web"],
    primitiveCounterpart: "@niwa/ui/primitives re-exports this same Progress component.",
    Preview: ProgressPreview,
  },
  {
    slug: "spinner-skeleton",
    name: "Spinner & Skeleton",
    group: "components",
    exports: ["Spinner", "FullPageLoader", "Skeleton"],
    purpose: "Loading indicators: Spinner for short waits, Skeleton for content-shaped placeholders.",
    whenToUse: [
      "Spinner: inline busy states such as buttons and small panels.",
      "Skeleton: lists and cards whose layout is known before data arrives.",
      "FullPageLoader: route-level hydration or auth gates.",
    ],
    whenNotToUse: ["Known progress: use Progress."],
    states: ["loading"],
    props: [
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Spinner diameter." },
      { name: "label", type: "string", default: '"Loading..."', description: "Accessible text (FullPageLoader)." },
      { name: "className", type: "string", description: "Skeleton sizing (h-*, w-*, rounded-*)." },
    ],
    a11yNotes: [
      "Pair spinners with visible or screen-reader text describing what is loading.",
      "Skeleton is aria-hidden; announce loading separately (e.g. aria-busy on the container).",
      "Skeleton uses .niwa-skeleton-sheen (token-tinted sweep), which collapses to a static placeholder under prefers-reduced-motion.",
    ],
    apps: ["auth-web", "blog-web", "labs", "open-po-webapp", "pustaka-web", "toko-web"],
    primitiveCounterpart: "@niwa/ui/primitives re-exports this same Skeleton component.",
    Preview: SpinnerSkeletonPreview,
  },
  {
    slug: "color-scheme-toggle",
    name: "ColorSchemeToggle",
    group: "components",
    exports: ["ColorSchemeToggle"],
    purpose: "Cycles system, light, and dark color schemes, persisted in localStorage.",
    whenToUse: ["App headers (icon variant) and settings pages (segmented variant)."],
    whenNotToUse: ["Brand switching: brands are set per app with data-brand."],
    states: ["default", "hover", "focus", "active"],
    props: [
      { name: "variant", type: '"icon" | "segmented"', default: '"icon"', description: "Compact icon button or 3-option pill bar." },
      { name: "label", type: "string", default: '"Color scheme preference"', description: "Accessible group or button label." },
      { name: "className", type: "string", description: "Extra classes." },
    ],
    a11yNotes: [
      "The icon variant announces the current and next scheme in aria-label.",
      "The segmented variant uses aria-pressed on each option.",
      "Syncs across tabs via the storage event.",
    ],
    apps: ["blog-web", "labs", "toko-web", "web"],
    Preview: ColorSchemeTogglePreview,
  },
  {
    slug: "form-field",
    name: "FormField",
    group: "components",
    exports: ["FormField"],
    purpose: "Label, hint, required marker, and error message wrapper for any form control.",
    whenToUse: ["Every input, select, and textarea in non-react-hook-form forms."],
    whenNotToUse: ["react-hook-form flows: use Form, FormField, and FormItem from @niwa/ui/primitives."],
    states: ["default", "error"],
    props: [
      { name: "label", type: "string", description: "Visible label text." },
      { name: "htmlFor", type: "string", description: "Matches the child control id." },
      { name: "hint", type: "string", description: "Helper text." },
      { name: "error", type: "string", description: "Error text shown in danger color." },
      { name: "required", type: "boolean", default: "false", description: "Shows a required marker." },
    ],
    a11yNotes: [
      "Set invalid on the child control when error is present so aria-invalid is applied.",
      "Error copy should explain how to fix the problem.",
    ],
    apps: ["auth-web", "labs"],
    primitiveCounterpart:
      "Form, FormField, FormItem, FormLabel, FormControl, and FormMessage from @niwa/ui/primitives (react-hook-form) are used by open-po-webapp and pustaka-web.",
    Preview: FormFieldPreview,
  },
  {
    slug: "card",
    name: "Card",
    group: "components",
    exports: ["Card"],
    purpose: "Elevated surface with an optional title, description, and actions header.",
    whenToUse: ["Grouping related content or settings on a page."],
    whenNotToUse: [
      "Full-page layouts: use templates such as SettingsLayout or DetailSplitLayout.",
      "Nesting cards inside cards.",
    ],
    states: ["default", "hover"],
    props: [
      { name: "title", type: "ReactNode", description: "Serif heading (18px)." },
      { name: "description", type: "ReactNode", description: "Muted supporting text." },
      { name: "actions", type: "ReactNode", description: "Right-aligned header slot." },
      { name: "interactive", type: "boolean", default: "false", description: "Applies spring hover lift, border focus, and elevated shadow (.niwa-card-interactive)." },
      { name: "contentClassName", type: "string", default: '"p-6"', description: "Body padding override." },
      { name: "className", type: "string", description: "Outer section classes." },
    ],
    a11yNotes: [
      "Renders a <section> with an <h2> when title is set; keep the heading order logical.",
      "In dark mode, elevation comes mostly from the --surface step and border, not the shadow.",
    ],
    apps: ["auth-web", "labs", "web"],
    primitiveCounterpart:
      "Card, CardHeader, CardTitle, CardDescription, CardContent, and CardFooter from @niwa/ui/primitives are used by blog-web, open-po-webapp, pustaka-web, and toko-web.",
    Preview: CardPreview,
  },
  {
    slug: "data-table",
    name: "DataTable",
    group: "components",
    exports: ["DataTable"],
    purpose: "Lightweight array-driven table with a sticky header and custom cell rendering.",
    whenToUse: ["Read-only tabular output such as query results and logs."],
    whenNotToUse: [
      "Rich, composable tables with custom rows: use Table from @niwa/ui/primitives.",
    ],
    states: ["default", "hover", "empty"],
    props: [
      { name: "columns", type: "string[]", description: "Header labels." },
      { name: "rows", type: "TCell[][]", description: "Row data." },
      { name: "renderCell", type: "(cell, rowIndex, cellIndex) => ReactNode", description: "Custom cell renderer." },
      { name: "getCellClassName", type: "(cell, rowIndex, cellIndex) => string | undefined", description: "Per-cell classes." },
      { name: "emptyMessage", type: "string", default: '"Query returned 0 rows."', description: "Shown when rows is empty." },
    ],
    a11yNotes: [
      "Uses native <table>, <thead>, and <th> semantics.",
      "Cells truncate at max-w-xs; give the table full width when columns contain badges.",
    ],
    apps: ["labs"],
    primitiveCounterpart:
      "Table, TableHeader, TableRow, TableHead, TableBody, and TableCell from @niwa/ui/primitives are used by open-po-webapp, pustaka-web, and toko-web.",
    Preview: DataTablePreview,
  },
  {
    slug: "alert",
    name: "Alert",
    group: "components",
    exports: ["Alert"],
    purpose: "Inline feedback message in success, info, warning, or danger tones, with an optional action.",
    whenToUse: ["Form results, sync status, and inline errors."],
    whenNotToUse: ["Transient confirmations: use toast from @niwa/ui/hooks."],
    states: ["default", "error"],
    props: [
      { name: "variant", type: '"success" | "info" | "warning" | "danger" | "error"', default: '"info"', description: 'Semantic tone ("error" is a non-breaking alias for "danger").' },
      { name: "action", type: "ReactNode", description: "Optional trailing action, such as a button." },
      { name: "role", type: "string", default: 'danger/error/warning → "alert", otherwise "status"', description: "Live-region role override." },
    ],
    a11yNotes: [
      "Danger, error, and warning alerts default to role=\"alert\"; success and info use role=\"status\".",
      "Icons use Lucide SVGs inheriting the semantic foreground color (> 6:1 contrast on soft surfaces).",
      "Brand accents near red (Terracotta, Waterlily) must not stand in for errors: use variant=\"danger\".",
    ],
    apps: ["auth-web", "blog-web", "labs", "toko-web"],
    Preview: AlertPreview,
  },
  {
    slug: "empty-state",
    name: "EmptyState",
    group: "components",
    exports: ["EmptyState"],
    purpose: "Placeholder shown when a list, search, or query returns no results.",
    whenToUse: ["Zero-data lists, empty search results, and first-run screens."],
    whenNotToUse: ["Errors: use Alert with variant=\"error\"."],
    states: ["empty"],
    props: [
      { name: "icon", type: "ReactNode", description: "Optional Lucide icon." },
      { name: "title", type: "ReactNode", description: "Short headline." },
      { name: "description", type: "ReactNode", description: "Explains why the view is empty and what to do next." },
      { name: "action", type: "ReactNode", description: "Optional primary call to action." },
    ],
    a11yNotes: ["Mark decorative icons aria-hidden.", "Keep the action label specific (e.g. \"Create product\")."],
    apps: ["auth-web", "blog-web", "labs", "open-po-webapp", "toko-web"],
    Preview: EmptyStatePreview,
  },
  {
    slug: "page-header",
    name: "PageHeader",
    group: "components",
    exports: ["PageHeader"],
    purpose: "Page title block with kicker, description, and an actions slot.",
    whenToUse: ["The top of any page or major view."],
    whenNotToUse: ["Marketing heroes: use HeroSection from @niwa/ui/templates."],
    states: ["default"],
    props: [
      { name: "kicker", type: "string", description: "Uppercase micro-label above the title." },
      { name: "title", type: "ReactNode", description: "Page heading." },
      { name: "description", type: "ReactNode", description: "Supporting copy." },
      { name: "actions", type: "ReactNode", description: "Right-aligned actions." },
      { name: "className", type: "string", description: "Extra classes." },
    ],
    a11yNotes: ["Use one page-level heading per view.", "The kicker is decorative (11px); never put essential info there."],
    apps: ["auth-web", "blog-web", "labs", "open-po-webapp", "pustaka-web", "toko-web", "web"],
    Preview: PageHeaderPreview,
  },
  {
    slug: "divider",
    name: "Divider",
    group: "components",
    exports: ["Divider"],
    purpose: "Horizontal hairline separator with an optional centered label.",
    whenToUse: ["Separating groups within a card or form (e.g. \"or continue with\")."],
    whenNotToUse: ["Separating whole page sections: use spacing (py-8 / py-12)."],
    states: ["default"],
    props: [
      { name: "label", type: "string", description: "Optional centered label." },
      { name: "className", type: "string", description: "Extra classes." },
    ],
    a11yNotes: ["Purely visual; do not rely on it to convey structure."],
    apps: ["auth-web", "labs", "web"],
    Preview: DividerPreview,
  },
  {
    slug: "bottom-nav",
    name: "BottomNav",
    group: "patterns",
    exports: ["BottomNav", "BottomNavItem", "BottomNavItemContent", "bottomNavItemClasses"],
    purpose: "Mobile primary navigation bar, fixed to the bottom with safe-area insets.",
    whenToUse: ["Primary mobile navigation with 3–5 destinations in consumer apps."],
    whenNotToUse: [
      "Desktop navigation: it hides from md up by default.",
      "More than 5 destinations: use SidebarShell.",
    ],
    states: ["default", "hover", "focus", "active"],
    props: [
      { name: "fixed", type: "boolean", default: "true", description: "Fixed bottom bar on mobile; false for inline previews." },
      { name: "label", type: "string", default: '"Mobile navigation"', description: "aria-label for the nav landmark." },
      { name: "icon / label / active / badge", type: "ReactNode / string / boolean / ReactNode", description: "BottomNavItem content." },
      { name: "bottomNavItemClasses", type: "(active, className) => string", description: "Class helper for router Link items." },
    ],
    a11yNotes: [
      "Use Lucide icons with aria-hidden plus visible text labels; never Unicode glyphs.",
      "Active items set aria-current=\"page\".",
      "Items keep a 52px minimum height.",
    ],
    apps: ["labs", "open-po-webapp", "pustaka-web", "toko-web"],
    Preview: BottomNavPreview,
  },
  {
    slug: "chat",
    name: "Chat",
    group: "patterns",
    exports: ["ChatThread", "ChatBubble", "ChatDateDivider", "ChatComposer"],
    purpose: "Conversation thread, bubbles, date dividers, and composer for chat-like UIs.",
    whenToUse: ["Message threads, AI assistants, and citation excerpts (compact bubbles)."],
    whenNotToUse: ["Comment lists without conversational turn-taking."],
    states: ["default", "loading", "disabled"],
    props: [
      { name: "align", type: '"left" | "right"', default: '"left"', description: "Bubble side (ChatBubble)." },
      { name: "variant", type: '"default" | "soft" | "primary"', default: "left → default, right → soft", description: "Bubble tone (ChatBubble)." },
      { name: "compact / grouped", type: "boolean", default: "false", description: "Tighter padding / reduced gap for consecutive messages." },
      { name: "variant", type: '"plain" | "surface"', default: '"plain"', description: "Thread container style (ChatThread)." },
      { name: "value / onChange / onSubmit / isSubmitting / onStop", type: "ChatComposerProps", description: "Controlled composer; Enter sends, Shift+Enter adds a newline." },
    ],
    a11yNotes: [
      "Wrap live threads in an element with aria-live=\"polite\" when streaming responses.",
      "The composer's send button is disabled while empty or submitting.",
    ],
    apps: ["labs"],
    Preview: ChatPreview,
  },
];

export function findComponentDoc(slug: string | undefined) {
  return componentDocs.find((doc) => doc.slug === slug);
}
