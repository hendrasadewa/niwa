import { Link } from "react-router";
import { ColorSchemeToggle } from "@niwa/ui/components";

export function AnalyzerHeader() {
  return (
    <header className="sticky top-0 z-20 shrink-0 border-b border-border bg-surface/90 backdrop-blur-xs px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
      <div className="min-w-0 flex items-center gap-2.5">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-muted/70 px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <span aria-hidden="true">←</span>
          <span>Labs</span>
        </Link>

        <h1 className="truncate font-serif text-base sm:text-lg font-medium tracking-[-0.01em] text-foreground">
          WhatsApp Chat Analyzer
        </h1>
      </div>

      <ColorSchemeToggle variant="icon" className="shrink-0 h-8 w-8" />
    </header>
  );
}
