import type { HTMLAttributes } from "react";
import { cn } from "../utils/cn";

export type SkeletonProps = HTMLAttributes<HTMLDivElement>;

export function Skeleton({ className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "motion-safe:animate-pulse rounded-[var(--radius-md)] bg-surface-subtle",
        className
      )}
      {...props}
    />
  );
}
