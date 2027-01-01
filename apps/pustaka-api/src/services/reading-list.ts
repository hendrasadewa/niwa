import {
  executeAddToReadingList,
  executeUpdateReadingListStatus,
} from "@niwa/pustaka/application";
import {
  createDrizzleBookRepository,
  createDrizzleLibraryMemberRepository,
  createDrizzleLibraryRepository,
  createDrizzleReadingListRepository,
  pustakaClock,
  pustakaIds,
} from "../adapters/pustaka-repositories";
import { mapPustakaDomainError } from "../errors/map-domain-error";
import type { BookRepo } from "../repositories/books";
import type { LibraryRepo } from "../repositories/libraries";
import type { LibraryMemberRepo } from "../repositories/library-members";
import type {
  ReadingListRecord,
  ReadingListRepo,
} from "../repositories/reading-lists";
import type { ReadingListWithBook } from "../types/library";
import { createLibraryAccess } from "./library-access";

export type ReadingListServiceDeps = {
  bookRepo: BookRepo;
  readingListRepo: ReadingListRepo;
  libraryRepo: LibraryRepo;
  libraryMemberRepo: LibraryMemberRepo;
};

export function createReadingListService({
  bookRepo,
  readingListRepo,
  libraryRepo,
  libraryMemberRepo,
}: ReadingListServiceDeps) {
  const access = createLibraryAccess({ libraryRepo, libraryMemberRepo });
  const domainBookRepo = createDrizzleBookRepository(bookRepo);
  const domainReadingListRepo =
    createDrizzleReadingListRepository(readingListRepo);
  const domainLibraryRepo = createDrizzleLibraryRepository(libraryRepo);
  const domainMemberRepo =
    createDrizzleLibraryMemberRepository(libraryMemberRepo);

  return {
    // CQRS-Lite direct read
    async listForUser(userId: string): Promise<ReadingListWithBook[]> {
      const memberLibraryIds = await access.getMemberLibraryIds(userId);
      return readingListRepo.listByUserWithBook(userId, memberLibraryIds);
    },

    async addBook(input: {
      userId: string;
      bookId: string;
      status: string;
    }): Promise<ReadingListRecord> {
      try {
        const item = await executeAddToReadingList(input, {
          bookRepo: domainBookRepo,
          readingListRepo: domainReadingListRepo,
          libraryRepo: domainLibraryRepo,
          memberRepo: domainMemberRepo,
          ids: pustakaIds,
          clock: pustakaClock,
        });
        return {
          id: item.id,
          user_id: item.userId,
          book_id: item.bookId,
          status: item.status,
          updated_at: item.updatedAt,
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },

    async updateStatus(input: {
      userId: string;
      bookId: string;
      status: string;
    }): Promise<ReadingListRecord> {
      try {
        const item = await executeUpdateReadingListStatus(input, {
          bookRepo: domainBookRepo,
          readingListRepo: domainReadingListRepo,
          libraryRepo: domainLibraryRepo,
          memberRepo: domainMemberRepo,
          clock: pustakaClock,
        });
        return {
          id: item.id,
          user_id: item.userId,
          book_id: item.bookId,
          status: item.status,
          updated_at: item.updatedAt,
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },
  };
}

export type ReadingListService = ReturnType<typeof createReadingListService>;
