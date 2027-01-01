import {
  executeCreateBook,
  executeDeleteBook,
  executeMoveBook,
  executeUpdateBook,
} from "@niwa/pustaka/application";
import type { Book } from "@niwa/pustaka/domain/catalog";
import {
  createCoverStorageAdapter,
  createDrizzleBookRepository,
  createDrizzleBookshelfRepository,
  createDrizzleLibraryMemberRepository,
  createDrizzleLibraryRepository,
  pustakaClock,
  pustakaIds,
} from "../adapters/pustaka-repositories";
import { LibraryErrors } from "../errors/library";
import { mapPustakaDomainError } from "../errors/map-domain-error";
import type { BookRecord, BookRepo } from "../repositories/books";
import type { BookshelfRepo } from "../repositories/bookshelves";
import type { CoverStorageRepo } from "../repositories/cover-storage";
import type { LibraryRepo } from "../repositories/libraries";
import type { LibraryMemberRepo } from "../repositories/library-members";
import type { AuthUser } from "../types/auth";
import type { BookWithShelf } from "../types/library";
import { createLibraryAccess } from "./library-access";

export type BookServiceDeps = {
  bookRepo: BookRepo;
  bookshelfRepo: BookshelfRepo;
  coverStorageRepo: CoverStorageRepo;
  libraryRepo: LibraryRepo;
  libraryMemberRepo: LibraryMemberRepo;
};

function toBookRecord(book: Book): BookRecord {
  return {
    id: book.id,
    library_id: book.libraryId,
    title: book.title,
    author: book.author,
    isbn: book.isbn,
    total_pages: book.totalPages,
    cover_image_key: book.coverImageKey,
    bookshelf_id: book.bookshelfId,
    owner_id: book.ownerId,
    owner_name: book.ownerName,
    created_at: book.createdAt,
  };
}

export function createBookService({
  bookRepo,
  bookshelfRepo,
  coverStorageRepo,
  libraryRepo,
  libraryMemberRepo,
}: BookServiceDeps) {
  const access = createLibraryAccess({ libraryRepo, libraryMemberRepo });
  const domainLibraryRepo = createDrizzleLibraryRepository(libraryRepo);
  const domainMemberRepo =
    createDrizzleLibraryMemberRepository(libraryMemberRepo);
  const domainBookshelfRepo = createDrizzleBookshelfRepository(bookshelfRepo);
  const domainBookRepo = createDrizzleBookRepository(bookRepo);
  const coverStorage = createCoverStorageAdapter(coverStorageRepo);

  return {
    // CQRS-Lite direct read
    async listBooks(
      actor: AuthUser | null,
      filters: {
        search?: string;
        library_id?: string;
        bookshelf_id?: string;
        owner_id?: string;
        owned_by_me?: boolean;
      }
    ): Promise<BookWithShelf[]> {
      const viewerId = actor?.id ?? null;

      let resolvedLibraryId = filters.library_id;
      if (filters.library_id) {
        const { library } = await access.assertCanViewLibraryByIdOrSlug(
          filters.library_id,
          viewerId
        );
        resolvedLibraryId = library.id;
      }

      if (filters.owned_by_me && !viewerId) {
        return [];
      }

      const memberLibraryIds = await access.getMemberLibraryIds(viewerId);
      const effectiveOwnerId = filters.owned_by_me
        ? viewerId ?? undefined
        : filters.owner_id;

      return bookRepo.findAllWithShelf({
        search: filters.search,
        libraryId: resolvedLibraryId,
        bookshelfId: filters.bookshelf_id,
        ownerId: effectiveOwnerId,
        viewerUserId: viewerId,
        memberLibraryIds,
      });
    },

    async listOwnedByMe(
      actor: AuthUser,
      filters: { search?: string; library_id?: string } = {}
    ): Promise<BookWithShelf[]> {
      return this.listBooks(actor, {
        search: filters.search,
        library_id: filters.library_id,
        owned_by_me: true,
      });
    },

    // CQRS-Lite direct read
    async getBook(id: string, actor: AuthUser | null): Promise<BookWithShelf> {
      const book = await bookRepo.findByIdWithShelf(id);
      if (!book) {
        throw LibraryErrors.bookNotFound();
      }

      await access.assertCanViewLibraryById(
        book.library_id,
        actor?.id ?? null,
        () => LibraryErrors.bookNotFound()
      );

      return book;
    },

    async createBook(
      libraryId: string,
      input: {
        title: string;
        author: string;
        isbn: string;
        total_pages: number;
        cover_image_key?: string | null;
        bookshelf_id?: string | null;
        owner_id?: string | null;
        owner_name?: string;
      },
      actor: AuthUser
    ): Promise<BookRecord> {
      try {
        const book = await executeCreateBook(
          {
            libraryId,
            title: input.title,
            author: input.author,
            isbn: input.isbn,
            totalPages: input.total_pages,
            bookshelfId: input.bookshelf_id,
            ownerId: input.owner_id,
            ownerName: input.owner_name,
            actorId: actor.id,
            actorUsername: actor.username,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookshelfRepo: domainBookshelfRepo,
            bookRepo: domainBookRepo,
            ids: pustakaIds,
            clock: pustakaClock,
          }
        );
        return toBookRecord(book);
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async updateBook(
      id: string,
      updates: {
        title?: string;
        author?: string;
        isbn?: string;
        total_pages?: number;
        bookshelf_id?: string | null;
        owner_id?: string | null;
        owner_name?: string;
      },
      actor: AuthUser
    ): Promise<BookRecord> {
      try {
        const book = await executeUpdateBook(
          {
            bookId: id,
            title: updates.title,
            author: updates.author,
            isbn: updates.isbn,
            totalPages: updates.total_pages,
            bookshelfId: updates.bookshelf_id,
            ownerId: updates.owner_id,
            ownerName: updates.owner_name,
            actorId: actor.id,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookshelfRepo: domainBookshelfRepo,
            bookRepo: domainBookRepo,
          }
        );
        return toBookRecord(book);
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async moveBook(
      id: string,
      bookshelfId: string | null,
      actor: AuthUser
    ): Promise<BookRecord> {
      try {
        const book = await executeMoveBook(
          { bookId: id, bookshelfId, actorId: actor.id },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookshelfRepo: domainBookshelfRepo,
            bookRepo: domainBookRepo,
          }
        );
        return toBookRecord(book);
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async deleteBook(id: string, actor: AuthUser): Promise<{ id: string }> {
      try {
        return await executeDeleteBook(
          { bookId: id, actorId: actor.id },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookRepo: domainBookRepo,
            coverStorage,
          }
        );
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },
  };
}

export type BookService = ReturnType<typeof createBookService>;
