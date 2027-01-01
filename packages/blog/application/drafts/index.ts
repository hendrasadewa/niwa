import {
  BlogDomainError,
  createDraft,
  updateDraft,
  type Draft,
  type DraftRepository,
} from "../../domain/drafts/index.ts";
import {
  slugify,
  type ClockPort,
  type IdGeneratorPort,
  type MediaObjectStoragePort,
} from "../../domain/shared/index.ts";

export async function executeCreateDraft(
  command: {
    readonly authorId: string;
    readonly title?: string;
    readonly slug?: string;
    readonly description?: string;
    readonly markdown?: string;
    readonly tags?: readonly string[];
    readonly coverImageKey?: string | null;
    readonly bskyTeaser?: string;
    readonly crosspostToBsky?: boolean;
  },
  deps: {
    readonly draftRepo: DraftRepository;
    readonly ids: IdGeneratorPort;
    readonly clock: ClockPort;
  }
): Promise<Draft> {
  const now = deps.clock.nowSeconds();
  const baseSlug = command.slug || slugify(command.title || "untitled");
  const existingSlug = await deps.draftRepo.findBySlug(baseSlug);
  const slug = existingSlug
    ? `${baseSlug}-${deps.clock.nowMillis().toString(36)}`
    : baseSlug;

  const draft = createDraft({
    id: deps.ids.nextId(),
    authorId: command.authorId,
    title: command.title,
    slug,
    description: command.description,
    markdown: command.markdown,
    tags: command.tags,
    coverImageKey: command.coverImageKey,
    bskyTeaser: command.bskyTeaser,
    crosspostToBsky: command.crosspostToBsky,
    createdAt: now,
    updatedAt: now,
  });

  await deps.draftRepo.create(draft);
  return draft;
}

export async function executeUpdateDraft(
  command: {
    readonly id: string;
    readonly title?: string;
    readonly slug?: string;
    readonly description?: string;
    readonly markdown?: string;
    readonly tags?: readonly string[];
    readonly coverImageKey?: string | null;
    readonly bskyTeaser?: string;
    readonly crosspostToBsky?: boolean;
  },
  deps: {
    readonly draftRepo: DraftRepository;
    readonly mediaStorage: MediaObjectStoragePort;
    readonly clock: ClockPort;
  }
): Promise<Draft> {
  const existing = await deps.draftRepo.findById(command.id);
  if (!existing) {
    throw new BlogDomainError("DRAFT_NOT_FOUND", "Draft not found");
  }

  if (command.slug && command.slug !== existing.slug) {
    const conflict = await deps.draftRepo.findBySlug(command.slug, command.id);
    if (conflict) {
      throw new BlogDomainError(
        "SLUG_ALREADY_EXISTS",
        `A post or draft with slug "${command.slug}" already exists`,
        { slug: command.slug }
      );
    }
  }

  if (
    command.coverImageKey !== undefined &&
    existing.coverImageKey &&
    existing.coverImageKey !== command.coverImageKey
  ) {
    await deps.mediaStorage.deleteObject(existing.coverImageKey);
  }

  const updated = updateDraft(existing, {
    ...command,
    now: deps.clock.nowSeconds(),
  });
  await deps.draftRepo.update(updated);
  return updated;
}

export async function executeDeleteDraft(
  command: { readonly id: string },
  deps: {
    readonly draftRepo: DraftRepository;
    readonly mediaStorage: MediaObjectStoragePort;
  }
): Promise<void> {
  const existing = await deps.draftRepo.findById(command.id);
  if (!existing) {
    throw new BlogDomainError("DRAFT_NOT_FOUND", "Draft not found");
  }
  if (existing.coverImageKey) {
    await deps.mediaStorage.deleteObject(existing.coverImageKey);
  }
  await deps.draftRepo.delete(existing.id);
}
