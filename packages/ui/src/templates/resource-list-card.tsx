import type { HTMLAttributes, ReactNode } from "react";
import { Card } from "../components/card";
import { EmptyState } from "../components/empty-state";
import { Skeleton } from "../components/skeleton";
import { cn } from "../utils/cn";

export interface ResourceListCardProps
  extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title?: ReactNode;
  count?: number;
  description?: ReactNode;
  actions?: ReactNode;
  loading?: boolean;
  loadingNode?: ReactNode;
  isEmpty?: boolean;
  emptyState?: ReactNode;
  emptyTitle?: ReactNode;
  emptyDescription?: ReactNode;
  emptyIcon?: ReactNode;
  emptyAction?: ReactNode;
  /** When true (default), renders children inside a `divide-y divide-border` wrapper. */
  divided?: boolean;
  listClassName?: string;
  children?: ReactNode;
}

export function ResourceListCard({
  title,
  count,
  description,
  actions,
  loading = false,
  loadingNode,
  isEmpty = false,
  emptyState,
  emptyTitle = "No items yet",
  emptyDescription,
  emptyIcon,
  emptyAction,
  divided = true,
  listClassName,
  className,
  children,
  ...props
}: ResourceListCardProps) {
  const resolvedTitle =
    title !== undefined && count !== undefined ? (
      <span>
        {title}{" "}
        <span className="font-sans text-xs font-normal text-muted-foreground">
          ({count})
        </span>
      </span>
    ) : (
      title
    );

  return (
    <Card
      title={resolvedTitle}
      description={description}
      actions={actions}
      className={className}
      {...props}
    >
      {loading ? (
        loadingNode ?? (
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-[var(--radius-lg)]" />
            <Skeleton className="h-14 w-full rounded-[var(--radius-lg)]" />
            <Skeleton className="h-14 w-full rounded-[var(--radius-lg)]" />
          </div>
        )
      ) : isEmpty ? (
        emptyState ?? (
          <EmptyState
            icon={emptyIcon}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        )
      ) : (
        <div className={cn(divided && "divide-y divide-border", listClassName)}>
          {children}
        </div>
      )}
    </Card>
  );
}
