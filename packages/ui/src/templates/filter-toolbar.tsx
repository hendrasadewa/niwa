import type { HTMLAttributes, ReactNode } from "react";
import { Search, X } from "lucide-react";
import { Button } from "../components/button";
import { cn } from "../utils/cn";

export interface FilterToolbarProps extends HTMLAttributes<HTMLElement> {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  /** Optional custom search node if you need a form submit or custom input instead of the built-in search input. */
  searchSlot?: ReactNode;
  filters?: ReactNode;
  actions?: ReactNode;
  showReset?: boolean;
  onReset?: () => void;
  resetLabel?: string;
}

export function FilterToolbar({
  searchValue,
  onSearchChange,
  searchPlaceholder = "Search...",
  searchAriaLabel = "Search",
  searchSlot,
  filters,
  actions,
  showReset = false,
  onReset,
  resetLabel = "Reset",
  className,
  children,
  ...props
}: FilterToolbarProps) {
  const hasBuiltInSearch = onSearchChange !== undefined;

  return (
    <search
      className={cn(
        "flex flex-col gap-3 rounded-[var(--radius-2xl)] border border-border bg-surface p-4 shadow-[var(--shadow-card)] lg:flex-row lg:items-center",
        className
      )}
      {...props}
    >
      {searchSlot ? (
        <div className="min-w-0 flex-1">{searchSlot}</div>
      ) : hasBuiltInSearch ? (
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-label={searchAriaLabel}
            value={searchValue ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="h-9 w-full rounded-full border border-border bg-background pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:outline-2 focus-visible:outline-ring"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : null}

      {(filters || actions || (showReset && onReset)) && (
        <div className="flex flex-wrap items-center gap-2">
          {filters}
          {actions}
          {showReset && onReset && (
            <Button type="button" variant="ghost" size="sm" onClick={onReset}>
              {resetLabel}
            </Button>
          )}
        </div>
      )}

      {children}
    </search>
  );
}
