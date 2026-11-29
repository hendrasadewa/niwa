import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../utils/cn";
import {
  containerMaxWidthClasses,
  type ContainerMaxWidth,
} from "./container";

export type DetailSplitRatio = "1:1" | "1:2" | "2:1" | "3:2";

export interface DetailSplitLayoutProps extends HTMLAttributes<HTMLDivElement> {
  topBar?: ReactNode;
  primary: ReactNode;
  secondary: ReactNode;
  footer?: ReactNode;
  ratio?: DetailSplitRatio;
  maxWidth?: ContainerMaxWidth;
  gridClassName?: string;
}

const ratioConfig: Record<
  DetailSplitRatio,
  { grid: string; primary: string; secondary: string }
> = {
  "1:1": {
    grid: "grid-cols-1 md:grid-cols-2 gap-8",
    primary: "min-w-0",
    secondary: "min-w-0",
  },
  "1:2": {
    grid: "grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8",
    primary: "min-w-0 md:col-span-4 lg:col-span-3",
    secondary: "min-w-0 md:col-span-8 lg:col-span-9",
  },
  "2:1": {
    grid: "grid-cols-1 lg:grid-cols-3 gap-6",
    primary: "min-w-0 lg:col-span-2",
    secondary: "min-w-0",
  },
  "3:2": {
    grid: "grid-cols-1 lg:grid-cols-5 gap-6",
    primary: "min-w-0 lg:col-span-3",
    secondary: "min-w-0 lg:col-span-2",
  },
};

export function DetailSplitLayout({
  topBar,
  primary,
  secondary,
  footer,
  ratio = "1:1",
  maxWidth = "5xl",
  className,
  gridClassName,
  ...props
}: DetailSplitLayoutProps) {
  const layout = ratioConfig[ratio];

  return (
    <div
      className={cn(
        "mx-auto w-full space-y-6",
        containerMaxWidthClasses[maxWidth],
        className
      )}
      {...props}
    >
      {topBar && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {topBar}
        </div>
      )}

      <div className={cn("grid", layout.grid, gridClassName)}>
        <div className={layout.primary}>{primary}</div>
        <div className={layout.secondary}>{secondary}</div>
      </div>

      {footer && <div>{footer}</div>}
    </div>
  );
}
