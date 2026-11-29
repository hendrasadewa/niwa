import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { StandardDocumentSummaryDto } from "@niwa/blog-validators";

export const PUBLIC_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
  "https://hendrasadewa.com";

export const BLOG_SITE_URL =
  process.env.NEXT_PUBLIC_BLOG_SITE_URL?.replace(/\/+$/, "") ||
  "https://blog.hendrasadewa.com";

const BLOG_API_URL =
  process.env.NEXT_PUBLIC_BLOG_API_URL?.replace(/\/+$/, "") ||
  "https://blog.api.hendrasadewa.com";

interface CloudflareEnvWithBlogApi {
  BLOG_API?: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
}

export async function getRecentPosts(
  limit = 4
): Promise<StandardDocumentSummaryDto[]> {
  let response: Response | null = null;

  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx.env as unknown as CloudflareEnvWithBlogApi;
    if (env?.BLOG_API) {
      response = await env.BLOG_API.fetch(
        "https://blog-api.internal/api/v1/public/posts",
        {
          headers: { Accept: "application/json" },
        }
      );
    }
  } catch {
    // Outside Cloudflare Workers runtime (local next dev / build) — use HTTP fallback
  }

  if (!response) {
    try {
      response = await fetch(`${BLOG_API_URL}/api/v1/public/posts`, {
        headers: { Accept: "application/json" },
        next: { revalidate: 300 },
      });
    } catch {
      return [];
    }
  }

  if (!response.ok) {
    return [];
  }

  try {
    const data = (await response.json()) as {
      posts?: StandardDocumentSummaryDto[];
    };
    return (data.posts ?? []).slice(0, limit);
  } catch {
    return [];
  }
}

export function formatPostDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
