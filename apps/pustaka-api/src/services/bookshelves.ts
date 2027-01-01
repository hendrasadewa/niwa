import {
  executeCreateBookshelf,
  executeDeleteBookshelf,
  executeUpdateBookshelf,
} from "@niwa/pustaka/application";
import {
  createDrizzleBookshelfRepository,
  createDrizzleLibraryMemberRepository,
  createDrizzleLibraryRepository,
  pustakaClock,
  pustakaIds,
} from "../adapters/pustaka-repositories";
import { LibraryErrors } from "../errors/library";
import { mapPustakaDomainError } from "../errors/map-domain-error";
import type {
  BookshelfRecord,
  BookshelfRepo,
} from "../repositories/bookshelves";
import type { LibraryRepo } from "../repositories/libraries";
import type { LibraryMemberRepo } from "../repositories/library-members";
import type { AuthUser } from "../types/auth";
import { createLibraryAccess } from "./library-access";

export type BookshelfServiceDeps = {
  bookshelfRepo: BookshelfRepo;
  libraryRepo: LibraryRepo;
  libraryMemberRepo: LibraryMemberRepo;
};

export function createBookshelfService({
  bookshelfRepo,
  libraryRepo,
  libraryMemberRepo,
}: BookshelfServiceDeps) {
  const access = createLibraryAccess({ libraryRepo, libraryMemberRepo });
  const domainLibraryRepo = createDrizzleLibraryRepository(libraryRepo);
  const domainMemberRepo =
    createDrizzleLibraryMemberRepository(libraryMemberRepo);
  const domainBookshelfRepo = createDrizzleBookshelfRepository(bookshelfRepo);

  return {
    // CQRS-Lite direct read
    async listBookshelves(
      actor: AuthUser | null,
      filters: { libraryId?: string } = {}
    ): Promise<BookshelfRecord[]> {
      const viewerId = actor?.id ?? null;

      if (filters.libraryId) {
        const { library } = await access.assertCanViewLibraryByIdOrSlug(
          filters.libraryId,
          viewerId
        );
        return bookshelfRepo.findByLibrary(library.id);
      }

      const memberLibraryIds = await access.getMemberLibraryIds(viewerId);
      return bookshelfRepo.findAccessible({
        viewerUserId: viewerId,
        memberLibraryIds,
      });
    },

    // CQRS-Lite direct read
    async getBookshelf(
      id: string,
      actor: AuthUser | null
    ): Promise<BookshelfRecord> {
      const shelf = await bookshelfRepo.findById(id);
      if (!shelf) {
        throw LibraryErrors.bookshelfNotFound();
      }

      await access.assertCanViewLibraryById(
        shelf.library_id,
        actor?.id ?? null,
        () => LibraryErrors.bookshelfNotFound()
      );

      return shelf;
    },

    async createBookshelf(
      libraryId: string,
      input: { name: string; location: string },
      actor: AuthUser
    ): Promise<BookshelfRecord> {
      try {
        const shelf = await executeCreateBookshelf(
          {
            libraryId,
            name: input.name,
            location: input.location,
            actorId: actor.id,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookshelfRepo: domainBookshelfRepo,
            ids: pustakaIds,
            clock: pustakaClock,
          }
        );

        return {
          id: shelf.id,
          library_id: shelf.libraryId,
          name: shelf.name,
          location: shelf.location,
          created_at: shelf.createdAt,
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async updateBookshelf(
      id: string,
      updates: { name?: string; location?: string },
      actor: AuthUser
    ): Promise<BookshelfRecord> {
      try {
        const shelf = await executeUpdateBookshelf(
          {
            bookshelfId: id,
            name: updates.name,
            location: updates.location,
            actorId: actor.id,
          },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookshelfRepo: domainBookshelfRepo,
          }
        );

        return {
          id: shelf.id,
          library_id: shelf.libraryId,
          name: shelf.name,
          location: shelf.location,
          created_at: shelf.createdAt,
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async deleteBookshelf(
      id: string,
      actor: AuthUser
    ): Promise<{ id: string }> {
      try {
        return await executeDeleteBookshelf(
          { bookshelfId: id, actorId: actor.id },
          {
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            bookshelfRepo: domainBookshelfRepo,
          }
        );
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },
  };
}

export type BookshelfService = ReturnType<typeof createBookshelfService>;
