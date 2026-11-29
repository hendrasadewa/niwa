import type { HTMLAttributes, ReactNode } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "../utils/cn";

export interface BrandLockupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  asChild?: boolean;
}

export function BrandLockup({
  icon,
  title,
  subtitle,
  asChild = false,
  className,
  children,
  ...props
}: BrandLockupProps) {
  if (asChild) {
    return (
      <Slot
        className={cn("group flex items-center gap-2.5", className)}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  return (
    <div className={cn("flex items-center gap-2.5", className)} {...props}>
      {icon && (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-lg)] bg-primary-soft text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          {icon}
        </span>
      )}
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-serif text-lg font-medium leading-tight tracking-tight text-foreground">
          {title}
        </span>
        {subtitle && (
          <span className="truncate text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {subtitle}
          </span>
        )}
      </span>
    </div>
  );
}
