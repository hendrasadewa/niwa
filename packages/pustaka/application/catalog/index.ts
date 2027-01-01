import {
  assertBookshelfBelongsToLibrary,
  CatalogDomainError,
  createBook,
  createBookshelf,
  isOwnedBookCoverKey,
  updateBook,
  updateBookshelf,
  type Book,
  type BookRepository,
  type Bookshelf,
  type BookshelfRepository,
} from "../../domain/catalog/index.ts";
import type {
  Library,
  LibraryMemberRepository,
  LibraryRepository,
} from "../../domain/libraries/index.ts";
import type {
  ClockPort,
  CoverStoragePort,
  IdGeneratorPort,
} from "../../domain/shared/index.ts";
import { assertLibraryOwner } from "../libraries/access.ts";

export interface CatalogDeps {
  readonly libraryRepo: LibraryRepository;
  readonly memberRepo: LibraryMemberRepository;
  readonly bookshelfRepo: BookshelfRepository;
  readonly bookRepo: BookRepository;
}

async function validateShelfForLibrary(
  bookshelfId: string | null | undefined,
  libraryId: string,
  bookshelfRepo: BookshelfRepository
): Promise<string | null> {
  if (bookshelfId === undefined || bookshelfId === null) {
    return null;
  }
  const shelf = await bookshelfRepo.findById(bookshelfId);
  return assertBookshelfBelongsToLibrary(shelf, libraryId).id;
}

async function resolveOwnerForCreate(
  library: Library,
  actor: { readonly id: string; readonly username: string },
  input: { readonly ownerId?: string | null; readonly ownerName?: string },
  memberRepo: LibraryMemberRepository
): Promise<{ ownerId: string | null; ownerName: string }> {
  if (typeof input.ownerId === "string" && input.ownerId.length > 0) {
    if (input.ownerId === library.ownerId) {
      return {
        ownerId: library.ownerId,
        ownerName: input.ownerName ?? actor.username ?? library.ownerName,
      };
    }
    const member = await memberRepo.findByLibraryAndUser(
      library.id,
      input.ownerId
    );
    if (!member) {
      throw new CatalogDomainError(
        "OWNER_NOT_MEMBER",
        "Assigned owner must be the library owner or a current library member"
      );
    }
    return {
      ownerId: member.userId,
      ownerName: input.ownerName ?? member.username,
    };
  }

  if (input.ownerId === null) {
    if (!input.ownerName) {
      throw new CatalogDomainError(
        "OWNER_NAME_REQUIRED",
        "owner_name is required when owner_id is null (non-account book owner)"
      );
    }
    return { ownerId: null, ownerName: input.ownerName };
  }

  if (input.ownerName) {
    return { ownerId: null, ownerName: input.ownerName };
  }

  return { ownerId: actor.id, ownerName: actor.username };
}

async function resolveOwnerForUpdate(
  library: Library,
  existing: Book,
  updates: { readonly ownerId?: string | null; readonly ownerName?: string },
  memberRepo: LibraryMemberRepository
): Promise<{ ownerId: string | null; ownerName: string }> {
  if (updates.ownerId === undefined && updates.ownerName === undefined) {
    return { ownerId: existing.ownerId, ownerName: existing.ownerName };
  }

  if (typeof updates.ownerId === "string" && updates.ownerId.length > 0) {
    if (updates.ownerId === library.ownerId) {
      return {
        ownerId: library.ownerId,
        ownerName: updates.ownerName ?? library.ownerName,
      };
    }
    const member = await memberRepo.findByLibraryAndUser(
      library.id,
      updates.ownerId
    );
    if (!member) {
      throw new CatalogDomainError(
        "OWNER_NOT_MEMBER",
        "Assigned owner must be the library owner or a current library member"
      );
    }
    return {
      ownerId: member.userId,
      ownerName: updates.ownerName ?? member.username,
    };
  }

  if (updates.ownerId === null) {
    const nextName = updates.ownerName ?? existing.ownerName;
    if (!nextName) {
      throw new CatalogDomainError(
        "OWNER_NAME_REQUIRED",
        "owner_name is required when owner_id is null (non-account book owner)"
      );
    }
    return { ownerId: null, ownerName: nextName };
  }

  return {
    ownerId: existing.ownerId,
    ownerName: updates.ownerName ?? existing.ownerName,
  };
}

export async function executeCreateBookshelf(
  command: {
    readonly libraryId: string;
    readonly name: string;
    readonly location: string;
    readonly actorId: string;
  },
  deps: Pick<CatalogDeps, "libraryRepo" | "memberRepo" | "bookshelfRepo"> & {
    readonly ids: IdGeneratorPort;
    readonly clock: ClockPort;
  }
): Promise<Bookshelf> {
  const library = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );
  const shelf = createBookshelf({
    id: deps.ids.nextId(),
    libraryId: library.id,
    name: command.name,
    location: command.location,
    createdAt: deps.clock.nowSeconds(),
  });
  await deps.bookshelfRepo.create(shelf);
  return shelf;
}

export async function executeUpdateBookshelf(
  command: {
    readonly bookshelfId: string;
    readonly name?: string;
    readonly location?: string;
    readonly actorId: string;
  },
  deps: Pick<CatalogDeps, "libraryRepo" | "memberRepo" | "bookshelfRepo">
): Promise<Bookshelf> {
  const existing = await deps.bookshelfRepo.findById(command.bookshelfId);
  if (!existing) {
    throw new CatalogDomainError("BOOKSHELF_NOT_FOUND", "Bookshelf not found");
  }
  await assertLibraryOwner(
    existing.libraryId,
    command.actorId,
    deps,
    () => new CatalogDomainError("BOOKSHELF_NOT_FOUND", "Bookshelf not found")
  );
  const updated = updateBookshelf(existing, command);
  await deps.bookshelfRepo.update(updated);
  return updated;
}

export async function executeDeleteBookshelf(
  command: { readonly bookshelfId: string; readonly actorId: string },
  deps: Pick<CatalogDeps, "libraryRepo" | "memberRepo" | "bookshelfRepo">
): Promise<{ id: string }> {
  const existing = await deps.bookshelfRepo.findById(command.bookshelfId);
  if (!existing) {
    throw new CatalogDomainError("BOOKSHELF_NOT_FOUND", "Bookshelf not found");
  }
  await assertLibraryOwner(
    existing.libraryId,
    command.actorId,
    deps,
    () => new CatalogDomainError("BOOKSHELF_NOT_FOUND", "Bookshelf not found")
  );
  await deps.bookshelfRepo.deleteById(existing.id);
  return { id: existing.id };
}

export async function executeCreateBook(
  command: {
    readonly libraryId: string;
    readonly title: string;
    readonly author: string;
    readonly isbn: string;
    readonly totalPages: number;
    readonly bookshelfId?: string | null;
    readonly ownerId?: string | null;
    readonly ownerName?: string;
    readonly actorId: string;
    readonly actorUsername: string;
  },
  deps: CatalogDeps & { readonly ids: IdGeneratorPort; readonly clock: ClockPort }
): Promise<Book> {
  const library = await assertLibraryOwner(
    command.libraryId,
    command.actorId,
    deps
  );
  const resolvedBookshelfId = await validateShelfForLibrary(
    command.bookshelfId,
    library.id,
    deps.bookshelfRepo
  );
  const resolvedOwner = await resolveOwnerForCreate(
    library,
    { id: command.actorId, username: command.actorUsername },
    command,
    deps.memberRepo
  );
  const book = createBook({
    id: deps.ids.nextId(),
    libraryId: library.id,
    title: command.title,
    author: command.author,
    isbn: command.isbn,
    totalPages: command.totalPages,
    coverImageKey: null,
    bookshelfId: resolvedBookshelfId,
    ownerId: resolvedOwner.ownerId,
    ownerName: resolvedOwner.ownerName,
    createdAt: deps.clock.nowSeconds(),
  });
  await deps.bookRepo.create(book);
  return book;
}

export async function executeUpdateBook(
  command: {
    readonly bookId: string;
    readonly title?: string;
    readonly author?: string;
    readonly isbn?: string;
    readonly totalPages?: number;
    readonly bookshelfId?: string | null;
    readonly ownerId?: string | null;
    readonly ownerName?: string;
    readonly actorId: string;
  },
  deps: CatalogDeps
): Promise<Book> {
  const existing = await deps.bookRepo.findById(command.bookId);
  if (!existing) {
    throw new CatalogDomainError("BOOK_NOT_FOUND", "Book not found");
  }
  const library = await assertLibraryOwner(
    existing.libraryId,
    command.actorId,
    deps,
    () => new CatalogDomainError("BOOK_NOT_FOUND", "Book not found")
  );
  const nextBookshelfId =
    command.bookshelfId !== undefined
      ? await validateShelfForLibrary(
          command.bookshelfId,
          library.id,
          deps.bookshelfRepo
        )
      : existing.bookshelfId;
  const resolvedOwner = await resolveOwnerForUpdate(
    library,
    existing,
    command,
    deps.memberRepo
  );
  const updated = updateBook(existing, {
    title: command.title,
    author: command.author,
    isbn: command.isbn,
    totalPages: command.totalPages,
    bookshelfId: nextBookshelfId,
    ownerId: resolvedOwner.ownerId,
    ownerName: resolvedOwner.ownerName,
  });
  await deps.bookRepo.update(updated);
  return updated;
}

export async function executeMoveBook(
  command: {
    readonly bookId: string;
    readonly bookshelfId: string | null;
    readonly actorId: string;
  },
  deps: CatalogDeps
): Promise<Book> {
  const existing = await deps.bookRepo.findById(command.bookId);
  if (!existing) {
    throw new CatalogDomainError("BOOK_NOT_FOUND", "Book not found");
  }
  const library = await assertLibraryOwner(
    existing.libraryId,
    command.actorId,
    deps,
    () => new CatalogDomainError("BOOK_NOT_FOUND", "Book not found")
  );
  const nextBookshelfId = await validateShelfForLibrary(
    command.bookshelfId,
    library.id,
    deps.bookshelfRepo
  );
  await deps.bookRepo.updateLocation(existing.id, nextBookshelfId);
  return updateBook(existing, { bookshelfId: nextBookshelfId });
}

export async function executeDeleteBook(
  command: { readonly bookId: string; readonly actorId: string },
  deps: Pick<CatalogDeps, "libraryRepo" | "memberRepo" | "bookRepo"> & {
    readonly coverStorage: CoverStoragePort;
  }
): Promise<{ id: string }> {
  const existing = await deps.bookRepo.findById(command.bookId);
  if (!existing) {
    throw new CatalogDomainError("BOOK_NOT_FOUND", "Book not found");
  }
  await assertLibraryOwner(
    existing.libraryId,
    command.actorId,
    deps,
    () => new CatalogDomainError("BOOK_NOT_FOUND", "Book not found")
  );
  if (isOwnedBookCoverKey(existing) && existing.coverImageKey) {
    await deps.coverStorage.delete(existing.coverImageKey);
  }
  await deps.bookRepo.deleteById(existing.id);
  return { id: existing.id };
}
