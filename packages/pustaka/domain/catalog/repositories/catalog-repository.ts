import type { Book, Bookshelf } from "../entities/catalog.ts";

export interface BookshelfRepository {
  findById(id: string): Promise<Bookshelf | null>;
  create(shelf: Bookshelf): Promise<void>;
  update(shelf: Bookshelf): Promise<void>;
  deleteById(id: string): Promise<void>;
}

export interface BookRepository {
  findById(id: string): Promise<Book | null>;
  countByLibrary(libraryId: string): Promise<number>;
  create(book: Book): Promise<void>;
  update(book: Book): Promise<void>;
  updateLocation(id: string, bookshelfId: string | null): Promise<void>;
  deleteById(id: string): Promise<void>;
}
