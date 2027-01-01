import { CatalogDomainError } from "../errors.ts";

export interface Bookshelf {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly location: string;
  readonly createdAt: number;
}

export interface Book {
  readonly id: string;
  readonly libraryId: string;
  readonly title: string;
  readonly author: string;
  readonly isbn: string;
  readonly totalPages: number;
  readonly coverImageKey: string | null;
  readonly bookshelfId: string | null;
  readonly ownerId: string | null;
  readonly ownerName: string;
  readonly createdAt: number;
}

export function createBookshelf(input: {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly location: string;
  readonly createdAt: number;
}): Bookshelf {
  return Object.freeze({ ...input });
}

export function updateBookshelf(
  shelf: Bookshelf,
  updates: { readonly name?: string; readonly location?: string }
): Bookshelf {
  return Object.freeze({
    ...shelf,
    name: updates.name ?? shelf.name,
    location: updates.location ?? shelf.location,
  });
}

export function assertBookshelfBelongsToLibrary(
  shelf: Bookshelf | null,
  libraryId: string
): Bookshelf {
  if (!shelf) {
    throw new CatalogDomainError(
      "BOOKSHELF_NOT_FOUND",
      "Target bookshelf does not exist"
    );
  }
  if (shelf.libraryId !== libraryId) {
    throw new CatalogDomainError(
      "BOOKSHELF_WRONG_LIBRARY",
      "Target bookshelf does not belong to this library"
    );
  }
  return shelf;
}

export function createBook(input: {
  readonly id: string;
  readonly libraryId: string;
  readonly title: string;
  readonly author: string;
  readonly isbn: string;
  readonly totalPages: number;
  readonly coverImageKey?: string | null;
  readonly bookshelfId?: string | null;
  readonly ownerId: string | null;
  readonly ownerName: string;
  readonly createdAt: number;
}): Book {
  return Object.freeze({
    ...input,
    coverImageKey: input.coverImageKey ?? null,
    bookshelfId: input.bookshelfId ?? null,
  });
}

export function updateBook(
  book: Book,
  updates: {
    readonly title?: string;
    readonly author?: string;
    readonly isbn?: string;
    readonly totalPages?: number;
    readonly bookshelfId?: string | null;
    readonly ownerId?: string | null;
    readonly ownerName?: string;
  }
): Book {
  return Object.freeze({
    ...book,
    title: updates.title ?? book.title,
    author: updates.author ?? book.author,
    isbn: updates.isbn ?? book.isbn,
    totalPages: updates.totalPages ?? book.totalPages,
    bookshelfId:
      updates.bookshelfId !== undefined ? updates.bookshelfId : book.bookshelfId,
    ownerId: updates.ownerId !== undefined ? updates.ownerId : book.ownerId,
    ownerName: updates.ownerName ?? book.ownerName,
  });
}

export function isOwnedBookCoverKey(book: Book): boolean {
  return Boolean(
    book.coverImageKey && book.coverImageKey.startsWith(`covers/${book.id}/`)
  );
}
