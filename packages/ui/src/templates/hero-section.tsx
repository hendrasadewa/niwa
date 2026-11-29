import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  containerMaxWidthClasses,
  type ContainerMaxWidth,
} from "./container";

export type HeroSectionVariant = "gradient" | "card" | "editorial" | "banner";

export interface HeroSectionProps
  extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  variant?: HeroSectionVariant;
  align?: "left" | "center";
  kicker?: ReactNode;
  badges?: ReactNode;
  media?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  /** Optional background cover image URL (used by `variant="banner"`). */
  backgroundImage?: string;
  backgroundAlt?: string;
  maxWidth?: ContainerMaxWidth;
}

export function HeroSection({
  variant = "card",
  align = "left",
  kicker,
  badges,
  media,
  title,
  description,
  actions,
  footer,
  backgroundImage,
  backgroundAlt = "",
  maxWidth = "5xl",
  className,
  children,
  ...props
}: HeroSectionProps) {
  const isCentered = align === "center";

  if (variant === "gradient") {
    return (
      <section
        className={cn(
          "border-b border-border bg-gradient-to-b from-primary-soft/60 via-surface-subtle/40 to-background py-14 sm:py-16",
          className
        )}
        {...props}
      >
        <div
          className={cn(
            "mx-auto w-full px-4 sm:px-6",
            containerMaxWidthClasses[maxWidth],
            isCentered && "flex flex-col items-center text-center"
          )}
        >
          {kicker && <div className="mb-4">{kicker}</div>}
          {badges && (
            <div
              className={cn(
                "mb-3 flex flex-wrap items-center gap-2",
                isCentered && "justify-center"
              )}
            >
              {badges}
            </div>
          )}
          <h1 className="font-serif text-3xl font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-5xl">
            {title}
          </h1>
          {description && (
            <p
              className={cn(
                "mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base",
                isCentered && "mx-auto"
              )}
            >
              {description}
            </p>
          )}
          {actions && (
            <div
              className={cn(
                "mt-7 flex w-full flex-wrap items-center gap-3",
                isCentered && "justify-center"
              )}
            >
              {actions}
            </div>
          )}
          {children}
          {footer && <div className="mt-4">{footer}</div>}
        </div>
      </section>
    );
  }

  if (variant === "editorial") {
    return (
      <section
        className={cn(
          isCentered
            ? "mx-auto mb-12 max-w-2xl space-y-4 text-center"
            : "mb-12 border-b border-border pb-10",
          className
        )}
        {...props}
      >
        {kicker && (
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-primary">
            {kicker}
          </p>
        )}
        {badges && (
          <div
            className={cn(
              "mt-2 flex flex-wrap items-center gap-2",
              isCentered && "justify-center"
            )}
          >
            {badges}
          </div>
        )}
        <h1
          className={cn(
            "mt-2 font-serif font-semibold tracking-tight text-foreground",
            isCentered ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl"
          )}
        >
          {title}
        </h1>
        {description && (
          <p
            className={cn(
              "mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground",
              isCentered && "mx-auto"
            )}
          >
            {description}
          </p>
        )}
        {actions && (
          <div
            className={cn(
              "mt-5 flex flex-wrap items-center gap-3",
              isCentered && "justify-center"
            )}
          >
            {actions}
          </div>
        )}
        {children}
        {footer && <div className="mt-4">{footer}</div>}
      </section>
    );
  }

  if (variant === "banner") {
    if (backgroundImage) {
      return (
        <section
          className={cn(
            "relative overflow-hidden rounded-[var(--radius-2xl)] border border-border shadow-[var(--shadow-card)]",
            className
          )}
          {...props}
        >
          <div className="relative h-48 w-full sm:h-64">
            <img
              src={backgroundImage}
              alt={backgroundAlt}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 p-6 text-white sm:flex-row sm:items-end sm:justify-between sm:p-8">
              <div className="min-w-0 space-y-2">
                {badges && (
                  <div className="flex flex-wrap items-center gap-2">
                    {badges}
                  </div>
                )}
                <h1 className="font-serif text-2xl font-medium tracking-[-0.015em] sm:text-4xl">
                  {title}
                </h1>
                {description && (
                  <p className="max-w-2xl text-sm text-white/85">
                    {description}
                  </p>
                )}
                {footer && <div className="pt-1">{footer}</div>}
              </div>
              {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {actions}
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }

    return (
      <section
        className={cn(
          "rounded-[var(--radius-2xl)] border border-border bg-surface p-6 shadow-[var(--shadow-card)] sm:p-8",
          className
        )}
        {...props}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
            {media && <div className="shrink-0">{media}</div>}
            <div className="min-w-0 space-y-1.5">
              {kicker && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  {kicker}
                </p>
              )}
              {badges && (
                <div className="flex flex-wrap items-center gap-2">
                  {badges}
                </div>
              )}
              <h1 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
                {title}
              </h1>
              {description && (
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              )}
              {footer && <div className="pt-1">{footer}</div>}
            </div>
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>
        {children}
      </section>
    );
  }

  // Default: "card"
  return (
    <section
      className={cn(
        "rounded-[var(--radius-2xl)] border border-border bg-surface p-8 shadow-[var(--shadow-card)] sm:p-10",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "max-w-2xl space-y-4",
          isCentered && "mx-auto flex flex-col items-center text-center"
        )}
      >
        {kicker && <div>{kicker}</div>}
        {badges && (
          <div
            className={cn(
              "flex flex-wrap items-center gap-2",
              isCentered && "justify-center"
            )}
          >
            {badges}
          </div>
        )}
        <h1 className="font-serif text-3xl font-medium leading-[1.1] tracking-[-0.02em] text-foreground sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>
        )}
        {actions && (
          <div
            className={cn(
              "flex flex-wrap gap-3 pt-2",
              isCentered && "justify-center"
            )}
          >
            {actions}
          </div>
        )}
        {children}
        {footer && <div className="pt-1">{footer}</div>}
      </div>
    </section>
  );
}
