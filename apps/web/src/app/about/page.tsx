import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Card, Divider, PageHeader } from "@niwa/ui/components";
import { SITE_PROFILE, SOCIAL_LINKS } from "@/content/site";

export const metadata: Metadata = {
  title: "About",
  description:
    "Background, engineering focus, and design principles behind Hendra Sadewa and the Niwa ecosystem.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16 space-y-12">
      <PageHeader
        kicker="About"
        title="Hendra Sadewa"
        description={SITE_PROFILE.aboutLead}
        actions={
          <Badge variant="primary" dot>
            {SITE_PROFILE.role} · {SITE_PROFILE.location}
          </Badge>
        }
      />

      <section className="space-y-4 text-sm sm:text-[15px] leading-relaxed text-muted-foreground">
        {SITE_PROFILE.aboutParagraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </section>

      <Divider label="Guiding Principles" />

      <section className="grid gap-4 sm:grid-cols-3">
        {SITE_PROFILE.principles.map((principle) => (
          <Card key={principle.title} contentClassName="space-y-2 p-5">
            <h2 className="font-serif text-base font-medium text-foreground">
              {principle.title}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {principle.description}
            </p>
          </Card>
        ))}
      </section>

      <Divider />

      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3 text-xs">
          {SOCIAL_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              target={link.external ? "_blank" : undefined}
              rel={link.external ? "noopener noreferrer" : undefined}
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </div>

        <Link
          href="/now"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          See what I&apos;m working on /now
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
