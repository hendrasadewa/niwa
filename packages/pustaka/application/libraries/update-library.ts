import {
  LibraryDomainError,
  updateLibrary,
  type Library,
  type LibraryMemberRepository,
  type LibraryRepository,
  type LibraryVisibility,
} from "../../domain/libraries/index.ts";
import type { ClockPort } from "../../domain/shared/index.ts";
import { assertLibraryOwner } from "./access.ts";

export interface UpdateLibraryCommand {
  readonly libraryId: string;
  readonly actorId: string;
  readonly name?: string;
  readonly slug?: string;
  readonly description?: string | null;
  readonly visibility?: LibraryVisibility;
}

export interface UpdateLibraryDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
  readonly clock: ClockPort;
}

export async function executeUpdateLibrary(
  command: UpdateLibraryCommand,
  deps: UpdateLibraryDeps
): Promise<Library> {
  const existing = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );

  let nextSlug = existing.slug;
  if (command.slug && command.slug !== existing.slug) {
    const conflict = await deps.libraryRepo.findBySlug(command.slug);
    if (conflict) {
      throw new LibraryDomainError(
        "LIBRARY_SLUG_CONFLICT",
        `A library with slug '${command.slug}' already exists`,
        { slug: command.slug }
      );
    }
    nextSlug = command.slug;
  }

  const updated = updateLibrary(existing, {
    name: command.name,
    slug: nextSlug,
    description: command.description,
    visibility: command.visibility,
    now: deps.clock.nowSeconds(),
  });

  await deps.libraryRepo.update(updated);
  return updated;
}
