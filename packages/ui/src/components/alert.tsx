import type { HTMLAttributes, ReactNode } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "../utils/cn";

/**
 * Semantic alert tones. `"error"` is a non-breaking alias for `"danger"`.
 */
export type AlertVariant = "danger" | "error" | "info" | "warning" | "success";

export interface AlertProps extends HTMLAttributes<HTMLDivElement> {
  variant?: AlertVariant;
  action?: ReactNode;
}

const variantClasses: Record<AlertVariant, string> = {
  danger: "border-danger-border bg-danger-soft text-danger-foreground",
  error: "border-danger-border bg-danger-soft text-danger-foreground",
  info: "border-info-border bg-info-soft text-info-foreground",
  warning: "border-warning-border bg-warning-soft text-warning-foreground",
  success: "border-success-border bg-success-soft text-success-foreground",
};

const variantIcons = {
  danger: AlertCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
  success: CheckCircle2,
} as const;

export function Alert({
  variant = "info",
  action,
  role,
  className,
  children,
  ...props
}: AlertProps) {
  const resolvedRole =
    role ??
    (variant === "danger" || variant === "error" || variant === "warning"
      ? "alert"
      : "status");
  const Icon = variantIcons[variant];

  return (
    <div
      role={resolvedRole}
      className={cn(
        "flex items-start gap-3 rounded-[var(--radius-lg)] border px-4 py-3 text-xs leading-relaxed shadow-[var(--shadow-card)]",
        variantClasses[variant],
        className
      )}
      {...props}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {action ? (
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">{children}</div>
          <div className="shrink-0">{action}</div>
        </div>
      ) : (
        <div className="min-w-0 flex-1">{children}</div>
      )}
    </div>
  );
}
