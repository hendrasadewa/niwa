import {
  CatalogDomainError,
  type BookRepository,
} from "../../domain/catalog/index.ts";
import type {
  LibraryMemberRepository,
  LibraryRepository,
} from "../../domain/libraries/index.ts";
import {
  assertValidReadingProgress,
  computeReadingPercentage,
  createBookReview,
  createReadingListItem,
  createReadingProgress,
  ReadingDomainError,
  updateReadingListItemStatus,
  type BookReview,
  type BookReviewRepository,
  type ReadingListItem,
  type ReadingListRepository,
  type ReadingProgressRepository,
} from "../../domain/reading/index.ts";
import type { ClockPort, IdGeneratorPort } from "../../domain/shared/index.ts";
import { assertCanViewLibrary } from "../libraries/access.ts";

export async function executeAddToReadingList(
  command: {
    readonly userId: string;
    readonly bookId: string;
    readonly status: string;
  },
  deps: {
    readonly bookRepo: BookRepository;
    readonly readingListRepo: ReadingListRepository;
    readonly libraryRepo: LibraryRepository;
    readonly memberRepo: LibraryMemberRepository;
    readonly ids: IdGeneratorPort;
    readonly clock: ClockPort;
  }
): Promise<ReadingListItem> {
  const book = await deps.bookRepo.findById(command.bookId);
  if (!book) {
    throw new CatalogDomainError("BOOK_NOT_FOUND", "Book not found");
  }
  await assertCanViewLibrary(
    book.libraryId,
    command.userId,
    deps,
    () => new CatalogDomainError("BOOK_NOT_FOUND", "Book not found")
  );
  const existing = await deps.readingListRepo.findByUserAndBook(
    command.userId,
    command.bookId
  );
  if (existing) {
    throw new ReadingDomainError(
      "READING_LIST_CONFLICT",
      "Book is already in your reading list"
    );
  }
  const item = createReadingListItem({
    id: deps.ids.nextId(),
    userId: command.userId,
    bookId: command.bookId,
    status: command.status,
    updatedAt: deps.clock.nowSeconds(),
  });
  await deps.readingListRepo.create(item);
  return item;
}

export async function executeUpdateReadingListStatus(
  command: {
    readonly userId: string;
    readonly bookId: string;
    readonly status: string;
  },
  deps: {
    readonly bookRepo: BookRepository;
    readonly readingListRepo: ReadingListRepository;
    readonly libraryRepo: LibraryRepository;
    readonly memberRepo: LibraryMemberRepository;
    readonly clock: ClockPort;
  }
): Promise<ReadingListItem> {
  const book = await deps.bookRepo.findById(command.bookId);
  if (!book) {
    throw new CatalogDomainError("BOOK_NOT_FOUND", "Book not found");
  }
  await assertCanViewLibrary(
    book.libraryId,
    command.userId,
    deps,
    () => new CatalogDomainError("BOOK_NOT_FOUND", "Book not found")
  );
  const existing = await deps.readingListRepo.findByUserAndBook(
    command.userId,
    command.bookId
  );
  if (!existing) {
    throw new ReadingDomainError(
      "READING_LIST_NOT_FOUND",
      "Book not found in your reading list"
    );
  }
  const updated = updateReadingListItemStatus(
    existing,
    command.status,
    deps.clock.nowSeconds()
  );
  await deps.readingListRepo.updateStatus(
    updated.id,
    updated.status,
    updated.updatedAt
  );
  return updated;
}

export async function executeUpdateReadingProgress(
  command: {
    readonly userId: string;
    readonly bookId: string;
    readonly lastPageRead: number;
  },
  deps: {
    readonly bookRepo: BookRepository;
    readonly progressRepo: ReadingProgressRepository;
    readonly libraryRepo: LibraryRepository;
    readonly memberRepo: LibraryMemberRepository;
    readonly ids: IdGeneratorPort;
    readonly clock: ClockPort;
  }
): Promise<{
  readonly id: string;
  readonly userId: string;
  readonly bookId: string;
  readonly lastPageRead: number;
  readonly totalPages: number;
  readonly percentage: number;
  readonly updatedAt: number;
}> {
  const book = await deps.bookRepo.findById(command.bookId);
  if (!book) {
    throw new CatalogDomainError("BOOK_NOT_FOUND", "Book not found");
  }
  await assertCanViewLibrary(
    book.libraryId,
    command.userId,
    deps,
    () => new CatalogDomainError("BOOK_NOT_FOUND", "Book not found")
  );
  assertValidReadingProgress(command.lastPageRead, book.totalPages);

  const existing = await deps.progressRepo.findByUserAndBook(
    command.userId,
    command.bookId
  );
  const updatedAt = deps.clock.nowSeconds();
  let progressId: string;

  if (existing) {
    progressId = existing.id;
    await deps.progressRepo.update(existing.id, command.lastPageRead, updatedAt);
  } else {
    progressId = deps.ids.nextId();
    await deps.progressRepo.create(
      createReadingProgress({
        id: progressId,
        userId: command.userId,
        bookId: command.bookId,
        lastPageRead: command.lastPageRead,
        updatedAt,
      })
    );
  }

  return {
    id: progressId,
    userId: command.userId,
    bookId: command.bookId,
    lastPageRead: command.lastPageRead,
    totalPages: book.totalPages,
    percentage: computeReadingPercentage(command.lastPageRead, book.totalPages),
    updatedAt,
  };
}

export async function executeCreateBookReview(
  command: {
    readonly bookId: string;
    readonly userId: string;
    readonly username: string;
    readonly rating: number;
    readonly reviewText: string;
  },
  deps: {
    readonly bookRepo: BookRepository;
    readonly reviewRepo: BookReviewRepository;
    readonly libraryRepo: LibraryRepository;
    readonly memberRepo: LibraryMemberRepository;
    readonly ids: IdGeneratorPort;
  }
): Promise<BookReview> {
  const book = await deps.bookRepo.findById(command.bookId);
  if (!book) {
    throw new CatalogDomainError("BOOK_NOT_FOUND", "Book not found");
  }
  await assertCanViewLibrary(
    book.libraryId,
    command.userId,
    deps,
    () => new CatalogDomainError("BOOK_NOT_FOUND", "Book not found")
  );
  const review = createBookReview({
    id: deps.ids.nextId(),
    userId: command.userId,
    username: command.username,
    bookId: command.bookId,
    rating: command.rating,
    reviewText: command.reviewText,
  });
  await deps.reviewRepo.create(review);
  return review;
}
