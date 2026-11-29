import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  containerMaxWidthClasses,
  type ContainerMaxWidth,
} from "./container";

export interface AppShellProps extends HTMLAttributes<HTMLDivElement> {
  header?: ReactNode;
  footer?: ReactNode;
  bottomNav?: ReactNode;
  maxWidth?: ContainerMaxWidth;
  /**
   * When true, `<main>` does not apply horizontal container padding or max-width,
   * allowing pages with full-bleed hero sections to control their own inner containers.
   */
  flush?: boolean;
  mainClassName?: string;
  children: ReactNode;
}

export function AppShell({
  header,
  footer,
  bottomNav,
  maxWidth = "6xl",
  flush = false,
  className,
  mainClassName,
  children,
  ...props
}: AppShellProps) {
  return (
    <div
      className={cn(
        "flex min-h-screen flex-col overflow-x-clip bg-background text-foreground",
        bottomNav && !footer && "pb-24 md:pb-8",
        className
      )}
      {...props}
    >
      {header}
      <main
        className={cn(
          "min-w-0 flex-1",
          !flush &&
            cn(
              "mx-auto w-full px-4 py-6 sm:px-6 sm:py-8",
              containerMaxWidthClasses[maxWidth]
            ),
          mainClassName
        )}
      >
        {children}
      </main>
      {footer}
      {bottomNav}
    </div>
  );
}
