import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";

export type WorkbenchMode = "split" | "viewport";
export type WorkbenchSidebarPosition = "left" | "right";
export type WorkbenchSidebarWidth = "290px" | "320px" | "330px";

export interface WorkbenchShellProps extends HTMLAttributes<HTMLDivElement> {
  mode?: WorkbenchMode;
  header?: ReactNode;
  banner?: ReactNode;
  sidebar: ReactNode;
  /** Optional mobile-specific sidebar override in `mode="viewport"` (defaults to `sidebar`). */
  mobileSidebar?: ReactNode;
  sidebarPosition?: WorkbenchSidebarPosition;
  sidebarWidth?: WorkbenchSidebarWidth;
  /** Used in `mode="viewport"` to toggle the desktop docked sidebar. */
  desktopSidebarOpen?: boolean;
  /** Used in `mode="viewport"` to toggle the mobile slide-over drawer. */
  mobileDrawerOpen?: boolean;
  onCloseMobileDrawer?: () => void;
  mobileDrawerLabel?: string;
  mainClassName?: string;
  children: ReactNode;
}

const splitGridClasses: Record<
  WorkbenchSidebarPosition,
  Record<WorkbenchSidebarWidth, string>
> = {
  left: {
    "290px": "lg:grid-cols-[290px_1fr]",
    "320px": "lg:grid-cols-[320px_1fr]",
    "330px": "lg:grid-cols-[330px_1fr]",
  },
  right: {
    "290px": "lg:grid-cols-[1fr_290px]",
    "320px": "lg:grid-cols-[1fr_320px]",
    "330px": "lg:grid-cols-[1fr_330px]",
  },
};

const desktopWidthClasses: Record<WorkbenchSidebarWidth, string> = {
  "290px": "w-[290px]",
  "320px": "w-[320px]",
  "330px": "w-[330px]",
};

export function WorkbenchShell({
  mode = "split",
  header,
  banner,
  sidebar,
  mobileSidebar,
  sidebarPosition = "left",
  sidebarWidth = "320px",
  desktopSidebarOpen = true,
  mobileDrawerOpen = false,
  onCloseMobileDrawer,
  mobileDrawerLabel = "Workspace sidebar",
  className,
  mainClassName,
  children,
  ...props
}: WorkbenchShellProps) {
  if (mode === "viewport") {
    return (
      <div
        className={cn(
          "flex h-dvh flex-col overflow-hidden bg-background font-sans text-foreground antialiased",
          className
        )}
        {...props}
      >
        {header}
        {banner}

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {desktopSidebarOpen && (
            <div
              className={cn(
                "hidden min-h-0 shrink-0 border-r border-border lg:block",
                desktopWidthClasses[sidebarWidth]
              )}
            >
              {sidebar}
            </div>
          )}

          {/* Mobile slide-over backdrop */}
          <div
            aria-hidden={!mobileDrawerOpen}
            onClick={onCloseMobileDrawer}
            className={cn(
              "fixed inset-0 z-30 bg-foreground/25 backdrop-blur-[1px] transition-opacity lg:hidden",
              mobileDrawerOpen
                ? "pointer-events-auto opacity-100"
                : "pointer-events-none opacity-0"
            )}
          />

          {/* Mobile slide-over drawer */}
          <div
            role="dialog"
            aria-label={mobileDrawerLabel}
            aria-modal="true"
            className={cn(
              "fixed inset-y-0 left-0 z-40 w-[min(88vw,340px)] border-r border-border bg-surface shadow-[var(--shadow-elevated)] transition-transform duration-200 ease-out lg:hidden",
              mobileDrawerOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            {mobileSidebar ?? sidebar}
          </div>

          <main
            className={cn("flex min-h-0 min-w-0 flex-1 flex-col", mainClassName)}
          >
            {children}
          </main>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex min-h-screen flex-col bg-background font-sans text-foreground antialiased",
        className
      )}
      {...props}
    >
      {header}
      {banner}

      <div
        className={cn(
          "grid flex-1 grid-cols-1 divide-y divide-border lg:divide-x lg:divide-y-0",
          splitGridClasses[sidebarPosition][sidebarWidth]
        )}
      >
        {sidebarPosition === "left" ? (
          <>
            {sidebar}
            <main className={cn("flex min-w-0 flex-col", mainClassName)}>
              {children}
            </main>
          </>
        ) : (
          <>
            <main className={cn("flex min-w-0 flex-col", mainClassName)}>
              {children}
            </main>
            {sidebar}
          </>
        )}
      </div>
    </div>
  );
}
