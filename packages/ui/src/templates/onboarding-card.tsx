import type { HTMLAttributes, ReactNode } from "react";
import { Card } from "../components/card";
import { cn } from "../utils/cn";

export interface OnboardingCardProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "title"> {
  icon?: ReactNode;
  kicker?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  maxWidth?: "xl" | "2xl";
  children: ReactNode;
}

export function OnboardingCard({
  icon,
  kicker,
  title,
  description,
  maxWidth = "xl",
  className,
  children,
  ...props
}: OnboardingCardProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full py-6",
        maxWidth === "2xl" ? "max-w-2xl" : "max-w-xl",
        className
      )}
      {...props}
    >
      <Card>
        <div className="mb-6 space-y-2">
          {icon && (
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-border bg-primary-soft text-primary-soft-foreground shadow-[var(--shadow-card)]">
              {icon}
            </div>
          )}
          {kicker && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {kicker}
            </p>
          )}
          <h2 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground">
            {title}
          </h2>
          {description && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        {children}
      </Card>
    </div>
  );
}
