import { executeUpdateReadingProgress } from "@niwa/pustaka/application";
import { computeReadingPercentage } from "@niwa/pustaka/domain/reading";
import {
  createDrizzleBookRepository,
  createDrizzleLibraryMemberRepository,
  createDrizzleLibraryRepository,
  createDrizzleReadingProgressRepository,
  pustakaClock,
  pustakaIds,
} from "../adapters/pustaka-repositories";
import { LibraryErrors } from "../errors/library";
import { mapPustakaDomainError } from "../errors/map-domain-error";
import type { BookRepo } from "../repositories/books";
import type { LibraryRepo } from "../repositories/libraries";
import type { LibraryMemberRepo } from "../repositories/library-members";
import type { ReadingProgressRepo } from "../repositories/reading-progress";
import type { ReadingProgressResponse } from "../types/library";
import { createLibraryAccess } from "./library-access";

export type ReadingProgressServiceDeps = {
  bookRepo: BookRepo;
  readingProgressRepo: ReadingProgressRepo;
  libraryRepo: LibraryRepo;
  libraryMemberRepo: LibraryMemberRepo;
};

export function createReadingProgressService({
  bookRepo,
  readingProgressRepo,
  libraryRepo,
  libraryMemberRepo,
}: ReadingProgressServiceDeps) {
  const access = createLibraryAccess({ libraryRepo, libraryMemberRepo });
  const domainBookRepo = createDrizzleBookRepository(bookRepo);
  const domainProgressRepo =
    createDrizzleReadingProgressRepository(readingProgressRepo);
  const domainLibraryRepo = createDrizzleLibraryRepository(libraryRepo);
  const domainMemberRepo =
    createDrizzleLibraryMemberRepository(libraryMemberRepo);

  return {
    // CQRS-Lite direct read
    async getProgress(
      userId: string,
      bookId: string
    ): Promise<ReadingProgressResponse> {
      const book = await bookRepo.findById(bookId);
      if (!book) {
        throw LibraryErrors.bookNotFound();
      }

      await access.assertCanViewLibraryById(
        book.library_id,
        userId,
        () => LibraryErrors.bookNotFound()
      );

      const record = await readingProgressRepo.findByUserAndBook(
        userId,
        bookId
      );
      const lastPageRead = record?.last_page_read ?? 0;

      return {
        id: record?.id ?? null,
        user_id: userId,
        book_id: bookId,
        last_page_read: lastPageRead,
        total_pages: book.total_pages,
        percentage: computeReadingPercentage(lastPageRead, book.total_pages),
        updated_at: record?.updated_at ?? null,
      };
    },

    async updateProgress(input: {
      userId: string;
      bookId: string;
      lastPageRead: number;
    }): Promise<ReadingProgressResponse> {
      try {
        const res = await executeUpdateReadingProgress(input, {
          bookRepo: domainBookRepo,
          progressRepo: domainProgressRepo,
          libraryRepo: domainLibraryRepo,
          memberRepo: domainMemberRepo,
          ids: pustakaIds,
          clock: pustakaClock,
        });
        return {
          id: res.id,
          user_id: res.userId,
          book_id: res.bookId,
          last_page_read: res.lastPageRead,
          total_pages: res.totalPages,
          percentage: res.percentage,
          updated_at: res.updatedAt,
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },
  };
}

export type ReadingProgressService = ReturnType<
  typeof createReadingProgressService
>;
