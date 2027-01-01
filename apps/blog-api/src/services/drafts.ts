import {
  executeCreateDraft,
  executeDeleteDraft,
  executeUpdateDraft,
} from "@niwa/blog/application";
import type { Draft } from "@niwa/blog/domain/drafts";
import type {
  CreateDraftInput,
  DraftDto,
  UpdateDraftInput,
} from "@niwa/blog-validators";
import {
  blogClock,
  blogIds,
  createDrizzleDraftRepository,
  createMediaStorageAdapter,
} from "../adapters/draft-repository";
import type { DraftRow } from "../db/schema";
import { BlogErrors } from "../errors/blog";
import { mapBlogDomainError } from "../errors/map-domain-error";
import type { DraftRepo } from "../repositories/drafts";
import type { MediaStorageRepo } from "../repositories/media-storage";
import { buildMediaPublicUrl } from "./media";

export interface DraftServiceDeps {
  draftRepo: DraftRepo;
  mediaStorageRepo: MediaStorageRepo;
  apiPublicUrl: string;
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

function mapDraftRow(row: DraftRow, apiPublicUrl: string): DraftDto {
  return {
    id: row.id,
    authorId: row.author_id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    markdown: row.markdown,
    tags: parseTags(row.tags_json),
    coverImageKey: row.cover_image_key,
    coverImageUrl: row.cover_image_key
      ? buildMediaPublicUrl(apiPublicUrl, row.cover_image_key)
      : null,
    bskyTeaser: row.bsky_teaser,
    crosspostToBsky: row.crosspost_to_bsky,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDomainDraft(draft: Draft, apiPublicUrl: string): DraftDto {
  return {
    id: draft.id,
    authorId: draft.authorId,
    title: draft.title,
    slug: draft.slug,
    description: draft.description,
    markdown: draft.markdown,
    tags: [...draft.tags],
    coverImageKey: draft.coverImageKey,
    coverImageUrl: draft.coverImageKey
      ? buildMediaPublicUrl(apiPublicUrl, draft.coverImageKey)
      : null,
    bskyTeaser: draft.bskyTeaser,
    crosspostToBsky: draft.crosspostToBsky,
    createdAt: draft.createdAt,
    updatedAt: draft.updatedAt,
  };
}

export function createDraftService({
  draftRepo,
  mediaStorageRepo,
  apiPublicUrl,
}: DraftServiceDeps) {
  const domainDraftRepo = createDrizzleDraftRepository(draftRepo);
  const mediaStorage = createMediaStorageAdapter(mediaStorageRepo);

  return {
    // CQRS-Lite direct read
    async listDrafts(authorId: string): Promise<DraftDto[]> {
      const rows = await draftRepo.listByAuthor(authorId);
      return rows.map((row) => mapDraftRow(row, apiPublicUrl));
    },

    // CQRS-Lite direct read
    async getDraft(id: string): Promise<DraftDto> {
      const row = await draftRepo.findById(id);
      if (!row) {
        throw BlogErrors.draftNotFound();
      }
      return mapDraftRow(row, apiPublicUrl);
    },

    async createDraft(
      authorId: string,
      input: CreateDraftInput
    ): Promise<DraftDto> {
      try {
        const draft = await executeCreateDraft(
          { authorId, ...input },
          {
            draftRepo: domainDraftRepo,
            ids: blogIds,
            clock: blogClock,
          }
        );
        return mapDomainDraft(draft, apiPublicUrl);
      } catch (err) {
        mapBlogDomainError(err);
      }
    },

    async updateDraft(
      id: string,
      input: UpdateDraftInput
    ): Promise<DraftDto> {
      try {
        const draft = await executeUpdateDraft(
          { id, ...input },
          {
            draftRepo: domainDraftRepo,
            mediaStorage,
            clock: blogClock,
          }
        );
        return mapDomainDraft(draft, apiPublicUrl);
      } catch (err) {
        mapBlogDomainError(err);
      }
    },

    async deleteDraft(id: string): Promise<void> {
      try {
        await executeDeleteDraft(
          { id },
          {
            draftRepo: domainDraftRepo,
            mediaStorage,
          }
        );
      } catch (err) {
        mapBlogDomainError(err);
      }
    },
  };
}

export type DraftService = ReturnType<typeof createDraftService>;
