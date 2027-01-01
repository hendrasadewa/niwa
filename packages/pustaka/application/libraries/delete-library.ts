import type { BookRepository } from "../../domain/catalog/index.ts";
import {
  assertLibraryDeletable,
  type LibraryMemberRepository,
  type LibraryRepository,
} from "../../domain/libraries/index.ts";
import { assertLibraryOwner } from "./access.ts";

export interface DeleteLibraryCommand {
  readonly libraryId: string;
  readonly actorId: string;
}

export interface DeleteLibraryDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
  readonly bookRepo: BookRepository;
}

export async function executeDeleteLibrary(
  command: DeleteLibraryCommand,
  deps: DeleteLibraryDeps
): Promise<{ id: string }> {
  const existing = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );

  const bookCount = await deps.bookRepo.countByLibrary(existing.id);
  assertLibraryDeletable(bookCount);

  await deps.libraryRepo.deleteById(existing.id);
  return { id: existing.id };
}
