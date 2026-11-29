import type { AnchorHTMLAttributes } from "react";
import { Slot } from "@radix-ui/react-slot";
import { ArrowLeft } from "lucide-react";
import { cn } from "../utils/cn";

export type BackLinkVariant = "pill" | "ghost";

export function backLinkClasses(
  variant: BackLinkVariant = "pill",
  className?: string
) {
  return cn(
    "inline-flex items-center gap-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring",
    variant === "pill"
      ? "rounded-full border border-border bg-surface-muted/70 px-3 py-1.5 text-muted-foreground hover:bg-surface-subtle hover:text-foreground"
      : "rounded-[var(--radius-md)] px-2 py-1 text-muted-foreground hover:bg-surface-subtle hover:text-foreground",
    className
  );
}

export interface BackLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: BackLinkVariant;
  asChild?: boolean;
  showArrow?: boolean;
}

export function BackLink({
  variant = "pill",
  asChild = false,
  showArrow = true,
  className,
  children,
  ...props
}: BackLinkProps) {
  const classes = backLinkClasses(variant, className);

  if (asChild) {
    return (
      <Slot className={classes} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <a className={classes} {...props}>
      {showArrow && <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </a>
  );
}
