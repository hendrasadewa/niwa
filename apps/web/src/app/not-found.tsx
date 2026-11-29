import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Badge, Card } from "@niwa/ui/components";
import { BLOG_SITE_URL } from "@/lib/blog";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-20 sm:py-28">
      <Card contentClassName="space-y-6 p-8 sm:p-10">
        <Badge variant="neutral" mono>
          404 · Not Found
        </Badge>
        <div className="space-y-2">
          <h1 className="font-serif text-3xl font-medium tracking-[-0.02em] text-foreground sm:text-4xl">
            This path isn&apos;t in the garden.
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            The page you&apos;re looking for may have moved when{" "}
            <span className="font-mono text-foreground">hendrasadewa.com</span>{" "}
            was rebuilt as part of the Niwa ecosystem.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return home
          </Link>
          <a
            href={BLOG_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
          >
            Visit the blog
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </a>
        </div>
      </Card>
    </div>
  );
}
