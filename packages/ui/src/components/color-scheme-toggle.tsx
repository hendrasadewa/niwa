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
  variant = "icon",
}: ColorSchemeToggleProps) {
  const [preference, setPreference] = useState<ColorSchemePreference>(() =>
    getStoredColorScheme()
  );
  const [animateIcon, setAnimateIcon] = useState(false);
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
      setAnimateIcon(true);
      setPreference(next);
      applyColorScheme(next);
    };
    const onSchemeChange = (event: Event) => {
      const next = (event as CustomEvent<ColorSchemePreference>).detail;
      if (next === "system" || next === "light" || next === "dark") {
        setAnimateIcon(true);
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
    setAnimateIcon(true);
    setPreference(next);
    if (
      typeof window !== "undefined" &&
      typeof document !== "undefined" &&
      "startViewTransition" in document &&
      typeof document.startViewTransition === "function" &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      try {
        const transition = document.startViewTransition(() => {
          applyColorScheme(next);
        });
        transition?.finished?.catch(() => {});
      } catch {
        applyColorScheme(next);
      }
      return;
    }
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
          "inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground shadow-[var(--shadow-card)] niwa-btn-motion motion-safe:active:scale-[0.95] hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring cursor-pointer",
          className
        )}
      >
        <span
          key={preference}
          className={cn(
            "inline-flex items-center justify-center",
            animateIcon && "niwa-icon-swap"
          )}
        >
          {preference === "system" ? (
            <Monitor className="h-4 w-4" aria-hidden="true" />
          ) : preference === "dark" ? (
            <Moon className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Sun className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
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
              "rounded-full px-3 py-1.5 text-xs font-medium niwa-btn-motion motion-safe:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-ring cursor-pointer",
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
