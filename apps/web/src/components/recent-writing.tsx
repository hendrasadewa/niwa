import { ArrowUpRight, BookOpen } from "lucide-react";
import type { StandardDocumentSummaryDto } from "@niwa/blog-validators";
import { Badge, Card } from "@niwa/ui/components";
import { BLOG_SITE_URL, formatPostDate } from "@/lib/blog";

interface RecentWritingProps {
  posts: StandardDocumentSummaryDto[];
}

export function RecentWriting({ posts }: RecentWritingProps) {
  return (
    <section id="writing" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Recent Writing
          </p>
          <h2 className="font-serif text-2xl font-medium tracking-[-0.015em] text-foreground sm:text-3xl">
            Notes &amp; Dispatches
          </h2>
        </div>
        <a
          href={BLOG_SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Read all on blog.hendrasadewa.com
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {posts.length === 0 ? (
        <Card contentClassName="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary-soft-foreground">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="font-serif text-base font-medium text-foreground">
                Published on ATProto via Standard.site
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Micro-essays, engineering notes, and TILs live on{" "}
                <span className="font-mono text-foreground">
                  blog.hendrasadewa.com
                </span>{" "}
                and syndicate to Bluesky.
              </p>
            </div>
          </div>
          <a
            href={BLOG_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-muted px-4 py-2 text-xs font-medium text-foreground transition-colors hover:bg-surface-subtle"
          >
            Open Blog
            <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          </a>
        </Card>
      ) : (
        <div className="divide-y divide-border rounded-[var(--radius-2xl)] border border-border bg-surface shadow-[var(--shadow-card)]">
          {posts.map((post) => {
            const href = `${BLOG_SITE_URL}/p/${encodeURIComponent(post.slug)}`;
            return (
              <article key={post.uri || post.slug}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex flex-col gap-2.5 p-5 sm:p-6 transition-colors hover:bg-surface-muted/60 first:rounded-t-[var(--radius-2xl)] last:rounded-b-[var(--radius-2xl)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <time dateTime={post.publishedAt}>
                        {formatPostDate(post.publishedAt)}
                      </time>
                      {post.readingTimeMinutes > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{post.readingTimeMinutes} min read</span>
                        </>
                      )}
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </div>

                  <h3 className="font-serif text-lg font-medium tracking-[-0.01em] text-foreground transition-colors group-hover:text-primary sm:text-xl">
                    {post.title}
                  </h3>

                  {post.description && (
                    <p className="line-clamp-2 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                      {post.description}
                    </p>
                  )}

                  {post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {post.tags.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="neutral" mono>
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </a>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
