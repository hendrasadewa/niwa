"use client";

import { useCallback, useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  COLOR_SCHEME_CHANGE_EVENT,
  COLOR_SCHEME_STORAGE_KEY,
  applyColorScheme,
  getStoredColorScheme,
  type ColorSchemePreference,
} from "../tokens";
import { cn } from "../utils/cn";

export interface ColorSchemeToggleProps {
  className?: string;
  label?: string;
  /** "segmented" renders the 3-option pill bar; "icon" renders a compact icon-only toggle button. */
  variant?: "segmented" | "icon";
}

export function ColorSchemeToggle({
  className,
  label = "Color scheme preference",
  variant = "segmented",
}: ColorSchemeToggleProps) {
  const [preference, setPreference] = useState<ColorSchemePreference>(() =>
    getStoredColorScheme()
  );
  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (event: MediaQueryListEvent) =>
      setSystemDark(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== COLOR_SCHEME_STORAGE_KEY) return;
      const next = getStoredColorScheme();
      setPreference(next);
      applyColorScheme(next);
    };
    const onSchemeChange = (event: Event) => {
      const next = (event as CustomEvent<ColorSchemePreference>).detail;
      if (next === "system" || next === "light" || next === "dark") {
        setPreference(next);
      }
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(COLOR_SCHEME_CHANGE_EVENT, onSchemeChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(COLOR_SCHEME_CHANGE_EVENT, onSchemeChange);
    };
  }, []);

  const handleSelect = useCallback((next: ColorSchemePreference) => {
    setPreference(next);
    applyColorScheme(next);
  }, []);

  if (variant === "icon") {
    const resolvedDark =
      preference === "dark" || (preference === "system" && systemDark);
    const nextPreference: ColorSchemePreference =
      preference === "system"
        ? resolvedDark
          ? "light"
          : "dark"
        : preference === "dark"
          ? "light"
          : "system";
    const statusText =
      preference === "system"
        ? `System (${systemDark ? "Dark" : "Light"})`
        : preference === "dark"
          ? "Dark"
          : "Light";

    return (
      <button
        type="button"
        aria-label={`${label}: ${statusText}. Switch to ${nextPreference}`}
        title={`Theme: ${statusText}`}
        onClick={() => handleSelect(nextPreference)}
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground shadow-[var(--shadow-card)] transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring cursor-pointer",
          className
        )}
      >
        {preference === "system" ? (
          <Monitor className="h-4 w-4" aria-hidden="true" />
        ) : preference === "dark" ? (
          <Moon className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Sun className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    );
  }

  const options: readonly { id: ColorSchemePreference; text: string }[] = [
    { id: "system", text: `System (${systemDark ? "Dark" : "Light"})` },
    { id: "light", text: "Light" },
    { id: "dark", text: "Dark" },
  ];

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-surface p-1 shadow-[var(--shadow-card)]",
        className
      )}
    >
      {options.map((option) => {
        const active = preference === option.id;
        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={active}
            onClick={() => handleSelect(option.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring cursor-pointer",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.text}
          </button>
        );
      })}
    </div>
  );
}
