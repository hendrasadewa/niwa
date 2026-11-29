import type { HTMLAttributes } from "react";
import { cn } from "../utils/cn";

export type SkeletonProps = HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "niwa-skeleton-sheen rounded-[var(--radius-md)] bg-surface-subtle",
        className
      )}
      {...props}
    />
  );
}
