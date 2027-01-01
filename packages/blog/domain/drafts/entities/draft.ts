import { BlogDomainError } from "../errors.ts";

export interface Draft {
  readonly id: string;
  readonly authorId: string;
  readonly title: string;
  readonly slug: string;
  readonly description: string;
  readonly markdown: string;
  readonly tags: readonly string[];
  readonly coverImageKey: string | null;
  readonly bskyTeaser: string;
  readonly crosspostToBsky: boolean;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export function createDraft(input: {
  readonly id: string;
  readonly authorId: string;
  readonly title?: string;
  readonly slug: string;
  readonly description?: string;
  readonly markdown?: string;
  readonly tags?: readonly string[];
  readonly coverImageKey?: string | null;
  readonly bskyTeaser?: string;
  readonly crosspostToBsky?: boolean;
  readonly createdAt: number;
  readonly updatedAt?: number;
}): Draft {
  return Object.freeze({
    id: input.id,
    authorId: input.authorId,
    title: input.title ?? "",
    slug: input.slug,
    description: input.description ?? "",
    markdown: input.markdown ?? "",
    tags: Object.freeze([...(input.tags ?? [])]),
    coverImageKey: input.coverImageKey ?? null,
    bskyTeaser: input.bskyTeaser ?? "",
    crosspostToBsky: input.crosspostToBsky ?? true,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt ?? input.createdAt,
  });
}

export function updateDraft(
  draft: Draft,
  updates: {
    readonly title?: string;
    readonly slug?: string;
    readonly description?: string;
    readonly markdown?: string;
    readonly tags?: readonly string[];
    readonly coverImageKey?: string | null;
    readonly bskyTeaser?: string;
    readonly crosspostToBsky?: boolean;
    readonly now: number;
  }
): Draft {
  return Object.freeze({
    ...draft,
    title: updates.title !== undefined ? updates.title : draft.title,
    slug: updates.slug !== undefined ? updates.slug : draft.slug,
    description:
      updates.description !== undefined
        ? updates.description
        : draft.description,
    markdown: updates.markdown !== undefined ? updates.markdown : draft.markdown,
    tags:
      updates.tags !== undefined
        ? Object.freeze([...updates.tags])
        : draft.tags,
    coverImageKey:
      updates.coverImageKey !== undefined
        ? updates.coverImageKey
        : draft.coverImageKey,
    bskyTeaser:
      updates.bskyTeaser !== undefined ? updates.bskyTeaser : draft.bskyTeaser,
    crosspostToBsky:
      updates.crosspostToBsky !== undefined
        ? updates.crosspostToBsky
        : draft.crosspostToBsky,
    updatedAt: updates.now,
  });
}

export function assertDraftReadyForPublish(
  draft: Pick<Draft, "title" | "slug" | "markdown">
): void {
  const missing: string[] = [];
  if (!draft.title.trim()) missing.push("title");
  if (!draft.slug.trim()) missing.push("slug");
  if (!draft.markdown.trim()) missing.push("markdown");
  if (missing.length > 0) {
    throw new BlogDomainError(
      "DRAFT_INCOMPLETE",
      `Draft cannot be published yet. Missing: ${missing.join(", ")}`,
      { missingFields: missing }
    );
  }
}
