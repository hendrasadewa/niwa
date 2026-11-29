import type { HTMLAttributes, ReactNode } from "react";
import { Skeleton } from "../components/skeleton";
import { cn } from "../utils/cn";

export interface StatGridProps extends HTMLAttributes<HTMLDivElement> {
  columns?: 2 | 3 | 4;
  children: ReactNode;
}

const gridColumnClasses: Record<2 | 3 | 4, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
};

export function StatGrid({
  columns = 4,
  className,
  children,
  ...props
}: StatGridProps) {
  return (
    <div
      className={cn("grid gap-4", gridColumnClasses[columns], className)}
      {...props}
    >
      {children}
    </div>
  );
}

export interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
  label: ReactNode;
  value: ReactNode;
  icon?: ReactNode;
  description?: ReactNode;
  footerAction?: ReactNode;
  loading?: boolean;
  variant?: "default" | "compact";
}

export function StatCard({
  label,
  value,
  icon,
  description,
  footerAction,
  loading = false,
  variant = "default",
  className,
  ...props
}: StatCardProps) {
  if (loading) {
    return (
      <Skeleton
        className={cn(
          variant === "compact"
            ? "h-24 rounded-[var(--radius-xl)]"
            : "h-28 rounded-[var(--radius-xl)]",
          className
        )}
      />
    );
  }

  if (variant === "compact") {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-border bg-surface-muted/60 p-4 text-center",
          className
        )}
        {...props}
      >
        {icon && (
          <div className="mb-1.5 text-primary" aria-hidden="true">
            {icon}
          </div>
        )}
        <div className="font-serif text-2xl font-medium tabular-nums text-foreground">
          {value}
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">{label}</div>
        {description && (
          <div className="mt-1 text-[11px] text-muted-foreground/80">
            {description}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex min-w-0 flex-col justify-between rounded-[var(--radius-xl)] border border-border bg-surface p-5 shadow-[var(--shadow-card)]",
        className
      )}
      {...props}
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <span className="truncate">{label}</span>
          {icon && (
            <span className="shrink-0 text-muted-foreground" aria-hidden="true">
              {icon}
            </span>
          )}
        </div>
        <div className="mt-2 font-serif text-2xl font-medium tabular-nums text-foreground sm:text-3xl">
          {value}
        </div>
      </div>

      {(description || footerAction) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          {description && <span>{description}</span>}
          {footerAction && <div className="shrink-0">{footerAction}</div>}
        </div>
      )}
    </div>
  );
}
