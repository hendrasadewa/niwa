import { executeCreateBookReview } from "@niwa/pustaka/application";
import {
  createDrizzleBookRepository,
  createDrizzleBookReviewRepository,
  createDrizzleLibraryMemberRepository,
  createDrizzleLibraryRepository,
  pustakaIds,
} from "../adapters/pustaka-repositories";
import { LibraryErrors } from "../errors/library";
import { mapPustakaDomainError } from "../errors/map-domain-error";
import type { BookRepo } from "../repositories/books";
import type { LibraryRepo } from "../repositories/libraries";
import type { LibraryMemberRepo } from "../repositories/library-members";
import type { ReviewRepo } from "../repositories/reviews";
import type { AuthUser } from "../types/auth";
import type { BookReviewResponse } from "../types/library";
import { createLibraryAccess } from "./library-access";

export type ReviewServiceDeps = {
  bookRepo: BookRepo;
  reviewRepo: ReviewRepo;
  libraryRepo: LibraryRepo;
  libraryMemberRepo: LibraryMemberRepo;
};

export function createReviewService({
  bookRepo,
  reviewRepo,
  libraryRepo,
  libraryMemberRepo,
}: ReviewServiceDeps) {
  const access = createLibraryAccess({ libraryRepo, libraryMemberRepo });
  const domainBookRepo = createDrizzleBookRepository(bookRepo);
  const domainReviewRepo = createDrizzleBookReviewRepository(reviewRepo);
  const domainLibraryRepo = createDrizzleLibraryRepository(libraryRepo);
  const domainMemberRepo =
    createDrizzleLibraryMemberRepository(libraryMemberRepo);

  return {
    // CQRS-Lite direct read
    async listReviews(
      bookId: string,
      actor: AuthUser | null
    ): Promise<BookReviewResponse[]> {
      const book = await bookRepo.findById(bookId);
      if (!book) {
        throw LibraryErrors.bookNotFound();
      }

      await access.assertCanViewLibraryById(
        book.library_id,
        actor?.id ?? null,
        () => LibraryErrors.bookNotFound()
      );

      return reviewRepo.findByBookId(bookId);
    },

    async createReview(input: {
      bookId: string;
      userId: string;
      username: string;
      rating: number;
      review_text: string;
    }): Promise<BookReviewResponse> {
      try {
        const review = await executeCreateBookReview(
          {
            bookId: input.bookId,
            userId: input.userId,
            username: input.username,
            rating: input.rating,
            reviewText: input.review_text,
          },
          {
            bookRepo: domainBookRepo,
            reviewRepo: domainReviewRepo,
            libraryRepo: domainLibraryRepo,
            memberRepo: domainMemberRepo,
            ids: pustakaIds,
          }
        );

        return {
          id: review.id,
          user_id: review.userId,
          username: review.username,
          book_id: review.bookId,
          rating: review.rating,
          review_text: review.reviewText,
        };
      } catch (err) {
        mapPustakaDomainError(err);
      }
    },
  };
}

export type ReviewService = ReturnType<typeof createReviewService>;
