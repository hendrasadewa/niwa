import type {
  BookReview,
  ReadingListItem,
  ReadingProgress,
} from "../entities/reading.ts";

export interface ReadingListRepository {
  findByUserAndBook(
    userId: string,
    bookId: string
  ): Promise<ReadingListItem | null>;
  create(item: ReadingListItem): Promise<void>;
  updateStatus(id: string, status: string, updatedAt: number): Promise<void>;
}

export interface ReadingProgressRepository {
  findByUserAndBook(
    userId: string,
    bookId: string
  ): Promise<ReadingProgress | null>;
  create(progress: ReadingProgress): Promise<void>;
  update(id: string, lastPageRead: number, updatedAt: number): Promise<void>;
}

export interface BookReviewRepository {
  create(review: BookReview): Promise<void>;
}
