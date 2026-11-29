import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Badge, Card, PageHeader } from "@niwa/ui/components";
import { NOW_CONTENT } from "@/content/site";

export const metadata: Metadata = {
  title: "Now",
  description:
    "What Hendra Sadewa is currently building, writing, reading, and tending in the Niwa ecosystem.",
};

export default function NowPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16 space-y-10">
      <PageHeader
        kicker="Living Snapshot"
        title="What I'm Doing Now"
        description={NOW_CONTENT.intro}
        actions={
          <Badge variant="neutral" mono>
            Updated · {NOW_CONTENT.lastUpdated}
          </Badge>
        }
      />

      <div className="space-y-5">
        {NOW_CONTENT.sections.map((section) => (
          <Card key={section.title} title={section.title} contentClassName="p-6">
            <ul className="space-y-3 text-sm leading-relaxed text-muted-foreground">
              {section.items.map((item) => (
                <li key={item} className="flex items-start gap-3">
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
      </div>

      <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
        <span>
          Inspired by{" "}
          <a
            href="https://nownownow.com/about"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:text-primary"
          >
            nownownow.com
          </a>
        </span>
        <Link
          href="/colophon"
          className="inline-flex items-center gap-1 font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Read the colophon
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
