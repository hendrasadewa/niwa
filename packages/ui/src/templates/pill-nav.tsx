import type { ButtonHTMLAttributes, HTMLAttributes } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "../utils/cn";

export type PillNavVariant = "nav" | "segmented";

export interface PillNavProps extends HTMLAttributes<HTMLElement> {
  variant?: PillNavVariant;
  label?: string;
}

export function PillNav({
  variant = "nav",
  label,
  className,
  children,
  ...props
}: PillNavProps) {
  return (
    <nav
      aria-label={label}
      className={cn(
        variant === "segmented"
          ? "inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted/70 p-1"
          : "flex items-center gap-1.5 overflow-x-auto",
        className
      )}
      {...props}
    >
      {children}
    </nav>
  );
}

export function pillNavItemClasses(
  active = false,
  className?: string,
  size: "sm" | "md" = "md"
) {
  return cn(
    "inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium niwa-btn-motion motion-safe:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-ring cursor-pointer select-none",
    size === "sm" ? "px-3 py-1.5 text-xs" : "px-3.5 py-2 text-xs",
    active
      ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
      : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
    className
  );
}

export interface PillNavItemProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  size?: "sm" | "md";
  asChild?: boolean;
}

export function PillNavItem({
  active = false,
  size = "md",
  asChild = false,
  className,
  type = "button",
  ...props
}: PillNavItemProps) {
  const classes = pillNavItemClasses(active, className, size);

  if (asChild) {
    return (
      <Slot
        aria-current={active ? "page" : undefined}
        className={classes}
        {...props}
      />
    );
  }

  return (
    <button
      type={type}
      aria-current={active ? "page" : undefined}
      className={classes}
      {...props}
    />
  );
}
