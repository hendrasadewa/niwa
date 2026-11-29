import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  containerMaxWidthClasses,
  type ContainerMaxWidth,
} from "./container";

export interface AppFooterProps extends HTMLAttributes<HTMLElement> {
  left?: ReactNode;
  right?: ReactNode;
  maxWidth?: ContainerMaxWidth;
  /** Adds extra bottom padding on mobile viewports (`pb-24 md:pb-6`) to clear a fixed BottomNav. */
  hasBottomNav?: boolean;
}

export function AppFooter({
  left,
  right,
  maxWidth = "6xl",
  hasBottomNav = false,
  className,
  children,
  ...props
}: AppFooterProps) {
  const hasTwoSlots = left !== undefined || right !== undefined;

  return (
    <footer
      className={cn(
        "border-t border-border py-6 text-xs text-muted-foreground",
        hasBottomNav && "pb-24 md:pb-6",
        className
      )}
      {...props}
    >
      {hasTwoSlots ? (
        <div
          className={cn(
            "mx-auto flex w-full flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6",
            containerMaxWidthClasses[maxWidth]
          )}
        >
          <div>{left}</div>
          <div>{right}</div>
        </div>
      ) : (
        <div
          className={cn(
            "mx-auto w-full px-4 text-center sm:px-6",
            containerMaxWidthClasses[maxWidth]
          )}
        >
          {children}
        </div>
      )}
    </footer>
  );
}
