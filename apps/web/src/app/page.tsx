import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail } from "lucide-react";
import { Badge, Card, Divider } from "@niwa/ui/components";
import { ArchitectureSection } from "@/components/architecture-section";
import { EcosystemGrid } from "@/components/ecosystem-grid";
import { LatestBuildStrip } from "@/components/latest-build-strip";
import { RecentWriting } from "@/components/recent-writing";
import { SITE_PROFILE, SOCIAL_LINKS } from "@/content/site";
import { BLOG_SITE_URL, getRecentPosts } from "@/lib/blog";

export const revalidate = 300;

export default async function HomePage() {
  const recentPosts = await getRecentPosts(4);

  return (
    <div className="mx-auto max-w-4xl px-6 py-12 sm:py-16 space-y-16 sm:space-y-20">
      {/* 1. Personal Hero & Intro */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary" dot>
            {SITE_PROFILE.role} · {SITE_PROFILE.location}
          </Badge>
          <Badge variant="neutral" mono>
            hendrasadewa.com
          </Badge>
        </div>

        <div className="space-y-4">
          <h1 className="max-w-3xl font-serif text-3xl font-medium leading-[1.18] tracking-[-0.02em] text-foreground sm:text-5xl">
            {SITE_PROFILE.heroHeadline}
          </h1>
          <p className="max-w-2xl text-sm sm:text-base leading-relaxed text-muted-foreground">
            {SITE_PROFILE.heroSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href={BLOG_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground shadow-[var(--shadow-card)] transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Read my writing
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="#ecosystem"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground shadow-[var(--shadow-card)] transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Explore Niwa
            <ArrowRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </a>
          <Link
            href="/now"
            className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            What I&apos;m doing /now
          </Link>
        </div>
      </section>

      <Divider />

      {/* 2. Live Recent Writing (blog-api) */}
      <RecentWriting posts={recentPosts} />

      <Divider />

      {/* 3. Niwa Ecosystem */}
      <EcosystemGrid />

      <Divider />

      {/* 4. Releases & Latest Build */}
      <LatestBuildStrip />

      <Divider />

      {/* 5. Niwa Architecture & Agent-Driven Development */}
      <ArchitectureSection />

      <Divider />

      {/* 5. Contact Strip */}
      <section id="contact" className="space-y-5">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Contact
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
            Say Hello
          </h2>
        </div>

        <Card contentClassName="flex flex-col gap-6 p-6 sm:p-8">
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Always happy to chat about web engineering, calm indie software,
            Cloudflare Workers, ATProto, or agent-assisted workflows.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target={link.external ? "_blank" : undefined}
                rel={link.external ? "noopener noreferrer" : undefined}
                className="group flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-border bg-surface-muted/50 px-4 py-3 transition-colors hover:border-primary/40 hover:bg-surface-muted"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-foreground">
                    {link.label}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground transition-colors group-hover:text-primary">
                    {link.handle}
                  </p>
                </div>
                {link.external ? (
                  <ArrowUpRight
                    className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                ) : (
                  <Mail
                    className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary"
                    aria-hidden="true"
                  />
                )}
              </a>
            ))}
          </div>
        </Card>
      </section>
    </div>
  );
}
