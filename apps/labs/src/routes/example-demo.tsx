import { Link } from "react-router";
import { Card, PageHeader } from "@niwa/ui/components";
import { BackLink } from "@niwa/ui/templates";

export default function ExampleDemoPage() {
  return (
    <div className="min-h-screen bg-background text-foreground font-sans antialiased">
      <div className="mx-auto max-w-3xl px-5 py-10 space-y-6">
        <BackLink asChild>
          <Link to="/">
            <span aria-hidden="true">←</span>
            <span>Back to labs</span>
          </Link>
        </BackLink>
        <PageHeader
          kicker="NIWA / LABS"
          title="Example Demo"
          description="Minimal starter route using @niwa/ui tokens and components."
        />
        <Card title="Starter Surface">
          <p className="text-sm text-muted-foreground">
            Ready for new experiments.
          </p>
        </Card>
      </div>
    </div>
  );
}
