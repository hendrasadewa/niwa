import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  containerMaxWidthClasses,
  type ContainerMaxWidth,
} from "./container";

export type SettingsLayoutVariant = "stack" | "split" | "two-col";

export interface SettingsLayoutProps extends HTMLAttributes<HTMLDivElement> {
  layout?: SettingsLayoutVariant;
  maxWidth?: ContainerMaxWidth;
  header?: ReactNode;
  /** Secondary column rendered alongside `children` when `layout="split"`. */
  aside?: ReactNode;
  children: ReactNode;
}

export function SettingsLayout({
  layout = "stack",
  maxWidth = layout === "stack" ? "3xl" : "5xl",
  header,
  aside,
  className,
  children,
  ...props
}: SettingsLayoutProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full space-y-6",
        containerMaxWidthClasses[maxWidth],
        className
      )}
      {...props}
    >
      {header}

      {layout === "split" ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="min-w-0 space-y-6 md:col-span-2">{children}</div>
          {aside && <div className="min-w-0 space-y-6">{aside}</div>}
        </div>
      ) : layout === "two-col" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">{children}</div>
      ) : (
        <div className="space-y-6">{children}</div>
      )}
    </div>
  );
}
