import type { Draft } from "../entities/draft.ts";

export interface DraftRepository {
  findById(id: string): Promise<Draft | null>;
  findBySlug(slug: string, excludeId?: string): Promise<Draft | null>;
  create(draft: Draft): Promise<void>;
  update(draft: Draft): Promise<void>;
  delete(id: string): Promise<void>;
}
