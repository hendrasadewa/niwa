import type { HTMLAttributes, ReactNode } from "react";
import { Spinner } from "../components/spinner";
import { cn } from "../utils/cn";

export interface AuthGateCardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  loading?: boolean;
  loadingLabel?: string;
  /** When true, occupies the full viewport height (`min-h-screen`); otherwise uses `min-h-[55vh]`. */
  fullScreen?: boolean;
}

export function AuthGateCard({
  icon,
  title,
  description,
  actions,
  loading = false,
  loadingLabel = "Checking session...",
  fullScreen = false,
  className,
  children,
  ...props
}: AuthGateCardProps) {
  const heightClass = fullScreen ? "min-h-screen" : "min-h-[55vh]";

  if (loading) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-3 px-4 py-12 text-center",
          heightClass,
          className
        )}
        {...props}
      >
        <Spinner size="md" />
        {loadingLabel && (
          <p className="text-xs text-muted-foreground">{loadingLabel}</p>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-md flex-col items-center justify-center px-4 py-12",
        heightClass,
        className
      )}
      {...props}
    >
      <div className="w-full rounded-[var(--radius-2xl)] border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)]">
        {icon && (
          <div
            aria-hidden="true"
            className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-primary-soft text-primary"
          >
            {icon}
          </div>
        )}
        <h1 className="font-serif text-xl font-medium tracking-tight text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        )}
        {children && <div className="mt-4">{children}</div>}
        {actions && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
