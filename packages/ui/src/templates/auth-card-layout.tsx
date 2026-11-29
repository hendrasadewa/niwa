import type { HTMLAttributes, ReactNode } from "react";
import { Card } from "../components/card";
import { cn } from "../utils/cn";

export interface AuthCardLayoutProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  brandIcon?: ReactNode;
  kicker?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthCardLayout({
  brandIcon,
  kicker,
  title,
  subtitle,
  footer,
  className,
  children,
  ...props
}: AuthCardLayoutProps) {
  return (
    <div
      className={cn(
        "flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12",
        className
      )}
      {...props}
    >
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          {brandIcon && (
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--radius-lg)] border border-border bg-primary-soft font-serif text-lg font-semibold text-primary-soft-foreground shadow-[var(--shadow-card)]">
              {brandIcon}
            </div>
          )}
          {kicker && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              {kicker}
            </p>
          )}
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-[-0.02em] text-foreground">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          )}
        </div>

        <Card className="shadow-[var(--shadow-elevated)]">{children}</Card>

        {footer && (
          <div className="text-center text-xs text-muted-foreground">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
