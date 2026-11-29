import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "../utils/cn";

export interface SidebarNavProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function SidebarNav({ className, children, ...props }: SidebarNavProps) {
  return (
    <div className={cn("space-y-5", className)} {...props}>
      {children}
    </div>
  );
}

export interface SidebarNavGroupProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
  children: ReactNode;
}

export function SidebarNavGroup({
  label,
  className,
  children,
  ...props
}: SidebarNavGroupProps) {
  return (
    <div className={cn("space-y-1.5", className)} {...props}>
      {label && (
        <p className="px-3 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {label}
        </p>
      )}
      <nav aria-label={label} className="space-y-1">
        {children}
      </nav>
    </div>
  );
}

export function sidebarNavItemClasses(active = false, className?: string) {
  return cn(
    "flex w-full shrink-0 items-center gap-2.5 rounded-full px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring cursor-pointer select-none",
    active
      ? "bg-primary text-primary-foreground shadow-[var(--shadow-card)]"
      : "text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
    className
  );
}

export interface SidebarNavItemProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  asChild?: boolean;
}

export function SidebarNavItem({
  active = false,
  asChild = false,
  className,
  type = "button",
  ...props
}: SidebarNavItemProps) {
  const classes = sidebarNavItemClasses(active, className);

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
