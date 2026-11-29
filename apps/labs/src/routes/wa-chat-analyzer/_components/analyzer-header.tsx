import { Link } from "react-router";
import { ColorSchemeToggle } from "@niwa/ui/components";
import { BackLink, ToolHeader } from "@niwa/ui/templates";

export function AnalyzerHeader() {
  return (
    <ToolHeader
      className="py-2.5"
      backLink={
        <BackLink asChild className="shrink-0">
          <Link to="/">
            <span aria-hidden="true">←</span>
            <span>Labs</span>
          </Link>
        </BackLink>
      }
      title="WhatsApp Chat Analyzer"
      actions={<ColorSchemeToggle variant="icon" className="h-8 w-8 shrink-0" />}
    />
  );
}
