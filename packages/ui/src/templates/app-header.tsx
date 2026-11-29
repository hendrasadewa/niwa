import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  containerMaxWidthClasses,
  type ContainerMaxWidth,
} from "./container";

export interface AppHeaderProps extends HTMLAttributes<HTMLElement> {
  brand?: ReactNode;
  nav?: ReactNode;
  actions?: ReactNode;
  /** Optional second-tier navigation bar rendered beneath the main h-16 header row. */
  subNav?: ReactNode;
  maxWidth?: ContainerMaxWidth;
  sticky?: boolean;
  innerClassName?: string;
  subNavClassName?: string;
}

export function AppHeader({
  brand,
  nav,
  actions,
  subNav,
  maxWidth = "6xl",
  sticky = true,
  className,
  innerClassName,
  subNavClassName,
  ...props
}: AppHeaderProps) {
  const widthClass = containerMaxWidthClasses[maxWidth];

  return (
    <header
      className={cn(
        "z-40 w-full border-b border-border bg-surface/90 backdrop-blur-md",
        sticky && "sticky top-0",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "mx-auto flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6",
          widthClass,
          innerClassName
        )}
      >
        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
          {brand}
          {nav}
        </div>
        {actions && (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        )}
      </div>

      {subNav && (
        <div
          className={cn(
            "border-t border-border/60 bg-surface/60",
            subNavClassName
          )}
        >
          <div
            className={cn(
              "mx-auto flex w-full items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6",
              widthClass
            )}
          >
            {subNav}
          </div>
        </div>
      )}
    </header>
  );
}
