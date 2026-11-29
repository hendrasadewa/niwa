import type { Metadata } from "next";
import { GitBranch, GitCommitHorizontal, PackageCheck } from "lucide-react";
import { Badge, Card, Divider, PageHeader, type BadgeVariant } from "@niwa/ui/components";
import { formatReleaseDate, NIWA_RELEASES } from "@/content/releases";
import { BUILD_INFO } from "@/generated/build-info";

export const metadata: Metadata = {
  title: "Releases & Builds",
  description:
    "Niwa ecosystem release milestones and latest monorepo build log deployed to Cloudflare Workers.",
};

function commitTypeVariant(type: string): BadgeVariant {
  switch (type) {
    case "feat":
      return "primary";
    case "fix":
      return "success";
    case "security":
      return "warning";
    default:
      return "neutral";
  }
}

export default function ReleasesPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16 space-y-12">
      <PageHeader
        kicker="Garden Changelog"
        title="Niwa Releases & Latest Build"
        description="Milestone releases across the Niwa monorepo alongside the live build stamp generated directly from git on every deploy."
        actions={
          <Badge variant="success" dot mono>
            HEAD · {BUILD_INFO.shortSha}
          </Badge>
        }
      />

      {/* Latest Build Stamp */}
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-primary" aria-hidden="true" />
            Current Production Build
          </span>
        }
        description="Snapshot captured at build time from the Niwa workspace."
        contentClassName="p-6"
      >
        <dl className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <div className="space-y-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Commit SHA
            </dt>
            <dd className="font-mono text-sm font-medium text-foreground">
              {BUILD_INFO.shortSha}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Branch
            </dt>
            <dd className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-foreground">
              <GitBranch className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {BUILD_INFO.branch}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Last Commit
            </dt>
            <dd className="font-mono text-sm text-foreground">
              {formatReleaseDate(BUILD_INFO.latestCommitDate)}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
              Edge Target
            </dt>
            <dd className="font-mono text-sm text-foreground">
              Cloudflare Workers
            </dd>
          </div>
        </dl>

        <div className="mt-4 border-t border-border/70 pt-3 text-xs text-muted-foreground">
          <span className="font-mono text-[11px] text-foreground">
            Latest change:
          </span>{" "}
          {BUILD_INFO.latestCommitSubject}
        </div>
      </Card>

      <Divider label="Ecosystem Releases" />

      {/* Curated Release Milestones */}
      <section className="space-y-5">
        {NIWA_RELEASES.map((release) => (
          <Card
            key={release.version}
            title={release.title}
            description={release.summary}
            actions={
              <div className="flex items-center gap-2">
                <Badge variant="primary" mono>
                  {release.version}
                </Badge>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatReleaseDate(release.date)}
                </span>
              </div>
            }
            contentClassName="space-y-4 p-6"
          >
            <div className="flex flex-wrap gap-1.5">
              {release.apps.map((app) => (
                <span key={app.name} data-brand={app.brand}>
                  <Badge variant="primary" dot>
                    {app.name}
                  </Badge>
                </span>
              ))}
            </div>

            <ul className="space-y-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">
              {release.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </section>

      <Divider label="Recent Monorepo Build Log" />

      {/* Auto-generated Git Build Log */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
            <GitCommitHorizontal className="h-4 w-4 text-primary" aria-hidden="true" />
            Latest {BUILD_INFO.commits.length} Commits
          </p>
          <span className="font-mono text-[11px] text-muted-foreground">
            hendrasadewa/niwa
          </span>
        </div>

        <div className="divide-y divide-border rounded-[var(--radius-2xl)] border border-border bg-surface shadow-[var(--shadow-card)]">
          {BUILD_INFO.commits.map((commit) => (
            <div
              key={commit.sha}
              className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-medium text-primary">
                  {commit.sha}
                </span>
                <Badge variant={commitTypeVariant(commit.type)} mono>
                  {commit.type}
                </Badge>
                <Badge variant="neutral" mono>
                  {commit.scope}
                </Badge>
                <span className="text-xs sm:text-[13px] text-foreground">
                  {commit.summary}
                </span>
              </div>
              <time
                dateTime={commit.date}
                className="shrink-0 font-mono text-[11px] text-muted-foreground"
              >
                {commit.date}
              </time>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
