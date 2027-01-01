import { ReadingDomainError } from "../errors.ts";

export interface ReadingListItem {
  readonly id: string;
  readonly userId: string;
  readonly bookId: string;
  readonly status: string;
  readonly updatedAt: number;
}

export interface ReadingProgress {
  readonly id: string;
  readonly userId: string;
  readonly bookId: string;
  readonly lastPageRead: number;
  readonly updatedAt: number;
}

export interface BookReview {
  readonly id: string;
  readonly userId: string;
  readonly username: string;
  readonly bookId: string;
  readonly rating: number;
  readonly reviewText: string;
}

export function createReadingListItem(input: {
  readonly id: string;
  readonly userId: string;
  readonly bookId: string;
  readonly status: string;
  readonly updatedAt: number;
}): ReadingListItem {
  return Object.freeze({ ...input });
}

export function updateReadingListItemStatus(
  item: ReadingListItem,
  status: string,
  now: number
): ReadingListItem {
  return Object.freeze({
    ...item,
    status,
    updatedAt: now,
  });
}

export function assertValidReadingProgress(
  lastPageRead: number,
  totalPages: number
): void {
  if (lastPageRead > totalPages) {
    throw new ReadingDomainError(
      "PROGRESS_EXCEEDS_TOTAL_PAGES",
      `last_page_read (${lastPageRead}) cannot exceed book total_pages (${totalPages})`,
      { lastPageRead, totalPages }
    );
  }
}

export function computeReadingPercentage(
  lastPageRead: number,
  totalPages: number
): number {
  return totalPages > 0 ? Math.round((lastPageRead / totalPages) * 100) : 0;
}

export function createReadingProgress(input: {
  readonly id: string;
  readonly userId: string;
  readonly bookId: string;
  readonly lastPageRead: number;
  readonly updatedAt: number;
}): ReadingProgress {
  return Object.freeze({ ...input });
}

export function createBookReview(input: {
  readonly id: string;
  readonly userId: string;
  readonly username: string;
  readonly bookId: string;
  readonly rating: number;
  readonly reviewText: string;
}): BookReview {
  return Object.freeze({ ...input });
}
