import Link from "next/link";
import { ArrowRight, GitCommitHorizontal } from "lucide-react";
import { Badge, Card } from "@niwa/ui/components";
import { formatReleaseDate, NIWA_RELEASES } from "@/content/releases";
import { BUILD_INFO } from "@/generated/build-info";

export function LatestBuildStrip() {
  const latestRelease = NIWA_RELEASES[0];
  const recentCommits = BUILD_INFO.commits.slice(0, 3);

  return (
    <section id="releases" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Garden Log
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
            Releases &amp; Latest Build
          </h2>
        </div>
        <Link
          href="/releases"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Full changelog &amp; build log
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <Card contentClassName="space-y-6 p-6">
        {/* Latest Build + Milestone Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              {latestRelease && (
                <Badge variant="primary" dot mono>
                  {latestRelease.version}
                </Badge>
              )}
              <Badge variant="success" dot mono>
                build {BUILD_INFO.shortSha}
              </Badge>
              <span className="font-mono text-[11px] text-muted-foreground">
                {formatReleaseDate(BUILD_INFO.latestCommitDate)}
              </span>
            </div>

            {latestRelease && (
              <>
                <h3 className="font-serif text-lg font-medium tracking-[-0.01em] text-foreground sm:text-xl">
                  {latestRelease.title}
                </h3>
                <p className="max-w-2xl text-xs sm:text-sm leading-relaxed text-muted-foreground">
                  {latestRelease.summary}
                </p>
              </>
            )}
          </div>

          {latestRelease && (
            <div className="flex flex-wrap gap-1.5 sm:justify-end">
              {latestRelease.apps.map((app) => (
                <span key={app.name} data-brand={app.brand}>
                  <Badge variant="primary">{app.name}</Badge>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Recent Commits Preview */}
        {recentCommits.length > 0 && (
          <div className="space-y-2.5 border-t border-border/70 pt-4">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
              <GitCommitHorizontal className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Latest Monorepo Activity ({BUILD_INFO.branch})
            </p>
            <ul className="space-y-2">
              {recentCommits.map((commit) => (
                <li
                  key={commit.sha}
                  className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                >
                  <div className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 font-mono text-[11px] text-primary">
                      {commit.sha}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      {commit.type}({commit.scope}):
                    </span>
                    <span className="truncate text-foreground/90">
                      {commit.summary}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                    {commit.date}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </section>
  );
}
