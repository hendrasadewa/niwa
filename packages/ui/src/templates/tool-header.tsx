import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";

export interface ToolHeaderProps
  extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  backLink?: ReactNode;
  title: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
}

export function ToolHeader({
  backLink,
  title,
  badges,
  actions,
  className,
  ...props
}: ToolHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface/90 px-4 py-3 backdrop-blur-md sm:px-5",
        className
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
        {backLink}
        <h1 className="truncate font-serif text-base font-medium tracking-[-0.01em] text-foreground sm:text-lg">
          {title}
        </h1>
        {badges}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}
