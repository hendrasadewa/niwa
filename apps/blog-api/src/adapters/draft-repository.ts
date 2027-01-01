import {
  createDraft,
  type Draft,
  type DraftRepository,
} from "@niwa/blog/domain/drafts";
import type {
  ClockPort,
  IdGeneratorPort,
  MediaObjectStoragePort,
} from "@niwa/blog/domain/shared";
import type { DraftRow } from "../db/schema";
import type { DraftRepo } from "../repositories/drafts";
import type { MediaStorageRepo } from "../repositories/media-storage";

export const blogClock: ClockPort = {
  nowSeconds: () => Math.floor(Date.now() / 1000),
  nowMillis: () => Date.now(),
};

export const blogIds: IdGeneratorPort = {
  nextId: () => crypto.randomUUID(),
};

export function createMediaStorageAdapter(
  repo: MediaStorageRepo
): MediaObjectStoragePort {
  return {
    deleteObject: (key) => repo.deleteObject(key),
  };
}

function parseTags(tagsJson: string): string[] {
  try {
    const parsed = JSON.parse(tagsJson) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((t): t is string => typeof t === "string")
      : [];
  } catch {
    return [];
  }
}

function toDomainDraft(row: DraftRow): Draft {
  return createDraft({
    id: row.id,
    authorId: row.author_id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    markdown: row.markdown,
    tags: parseTags(row.tags_json),
    coverImageKey: row.cover_image_key,
    bskyTeaser: row.bsky_teaser,
    crosspostToBsky: row.crosspost_to_bsky,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export function createDrizzleDraftRepository(repo: DraftRepo): DraftRepository {
  return {
    async findById(id) {
      const row = await repo.findById(id);
      return row ? toDomainDraft(row) : null;
    },
    async findBySlug(slug, excludeId) {
      const row = await repo.findBySlug(slug, excludeId);
      return row ? toDomainDraft(row) : null;
    },
    async create(draft) {
      await repo.create({
        id: draft.id,
        author_id: draft.authorId,
        title: draft.title,
        slug: draft.slug,
        description: draft.description,
        markdown: draft.markdown,
        tags_json: JSON.stringify(draft.tags),
        cover_image_key: draft.coverImageKey,
        bsky_teaser: draft.bskyTeaser,
        crosspost_to_bsky: draft.crosspostToBsky,
        created_at: draft.createdAt,
        updated_at: draft.updatedAt,
      });
    },
    async update(draft) {
      await repo.update(draft.id, {
        title: draft.title,
        slug: draft.slug,
        description: draft.description,
        markdown: draft.markdown,
        tags_json: JSON.stringify(draft.tags),
        cover_image_key: draft.coverImageKey,
        bsky_teaser: draft.bskyTeaser,
        crosspost_to_bsky: draft.crosspostToBsky,
        updated_at: draft.updatedAt,
      });
    },
    async delete(id) {
      await repo.delete(id);
    },
  };
}
