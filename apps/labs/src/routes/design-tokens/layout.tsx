import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router";
import { ArrowLeft, Sprout } from "lucide-react";
import { ColorSchemeToggle } from "@niwa/ui/components";
import {
  BrandLockup,
  SidebarNav,
  SidebarNavGroup,
  SidebarNavItem,
  SidebarShell,
} from "@niwa/ui/templates";
import {
  COLOR_SCHEME_CHANGE_EVENT,
  COLOR_SCHEME_STORAGE_KEY,
  applyColorScheme,
  brandThemes,
  getStoredColorScheme,
  resolveColorScheme,
  type ColorSchemePreference,
  type NiwaBrand,
} from "@niwa/ui/tokens";
import { componentDocs } from "./_data/component-registry";
import { DOCS_BASE, foundationTopics } from "./_data/navigation";
import type { DocsContext } from "./_lib/docs-context";

const brandOrder: readonly NiwaBrand[] = ["niwa", "auth", "preorder", "toko"];

interface NavItem {
  to: string;
  label: string;
}

const navGroups: readonly { label: string; items: readonly NavItem[] }[] = [
  {
    label: "Getting started",
    items: [
      { to: DOCS_BASE, label: "Overview" },
      { to: `${DOCS_BASE}/theming`, label: "Theming" },
      { to: `${DOCS_BASE}/adoption`, label: "Adoption" },
    ],
  },
  {
    label: "Foundations",
    items: foundationTopics.map((topic) => ({
      to: `${DOCS_BASE}/foundations/${topic.slug}`,
      label: topic.label,
    })),
  },
  {
    label: "Components",
    items: componentDocs
      .filter((doc) => doc.group === "components")
      .map((doc) => ({ to: `${DOCS_BASE}/components/${doc.slug}`, label: doc.name })),
  },
  {
    label: "Patterns",
    items: componentDocs
      .filter((doc) => doc.group === "patterns")
      .map((doc) => ({ to: `${DOCS_BASE}/components/${doc.slug}`, label: doc.name })),
  },
];

function normalizePath(path: string) {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

export default function DesignTokensLayout() {
  const location = useLocation();
  const currentPath = normalizePath(location.pathname);

  const [brand, setBrand] = useState<NiwaBrand>("niwa");
  const [schemePref, setSchemePref] = useState<ColorSchemePreference>(() =>
    getStoredColorScheme()
  );
  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== COLOR_SCHEME_STORAGE_KEY) return;
      const next = getStoredColorScheme();
      setSchemePref(next);
      applyColorScheme(next);
    };
    const onSchemeChange = (event: Event) => {
      const next = (event as CustomEvent<ColorSchemePreference>).detail;
      if (next === "system" || next === "light" || next === "dark") {
        setSchemePref(next);
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(COLOR_SCHEME_CHANGE_EVENT, onSchemeChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(COLOR_SCHEME_CHANGE_EVENT, onSchemeChange);
    };
  }, []);

  // Scroll to top on route change so long docs pages don't open mid-scroll
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [currentPath]);

  const handleCopy = useCallback((key: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1400);
  }, []);

  const resolvedScheme = resolveColorScheme(schemePref, systemDark);
  const activeBrand = brandThemes[brand];

  const context: DocsContext = {
    brand,
    schemePref,
    resolvedScheme,
    copiedKey,
    onCopy: handleCopy,
  };

  const brandSwitcher = (
    <div
      role="group"
      aria-label="Brand preview"
      className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-border bg-surface p-1 shadow-[var(--shadow-card)]"
    >
      {brandOrder.map((id) => {
        const item = brandThemes[id];
        const active = brand === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => setBrand(id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring cursor-pointer ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: active ? "currentColor" : item.swatchHex }}
            />
            {item.accentName}
          </button>
        );
      })}
    </div>
  );

  return (
    <div data-brand={activeBrand.dataBrandAttr} className="font-sans antialiased">
      <SidebarShell
        maxWidth="7xl"
        brand={
          <BrandLockup
            icon={<Sprout className="h-4 w-4" aria-hidden="true" />}
            title="Niwa Design System"
            subtitle="@niwa/ui"
          />
        }
        mobileHeaderActions={<ColorSchemeToggle variant="icon" />}
        sidebar={
          <SidebarNav>
            {navGroups.map((group) => (
              <SidebarNavGroup key={group.label} label={group.label}>
                {group.items.map((item) => (
                  <SidebarNavItem
                    key={item.to}
                    asChild
                    active={currentPath === item.to}
                  >
                    <Link to={item.to}>{item.label}</Link>
                  </SidebarNavItem>
                ))}
              </SidebarNavGroup>
            ))}
          </SidebarNav>
        }
        sidebarFooter={
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-surface-subtle hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to labs
          </Link>
        }
        topBar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            {brandSwitcher}
            <div className="hidden items-center gap-3 md:flex">
              <span className="font-mono text-[11px] text-muted-foreground">
                theme: {resolvedScheme}
                {schemePref === "system" ? " (auto)" : " (pinned)"}
              </span>
              <ColorSchemeToggle variant="icon" />
            </div>
          </div>
        }
      >
        <Outlet context={context} />
      </SidebarShell>
    </div>
  );
}
