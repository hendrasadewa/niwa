import { BlogDomainError } from "@niwa/blog/domain/drafts";
import { BlogErrors } from "./blog";

export function mapBlogDomainError(err: unknown): never {
  if (err instanceof BlogDomainError) {
    switch (err.code) {
      case "DRAFT_NOT_FOUND":
        throw BlogErrors.draftNotFound();
      case "SLUG_ALREADY_EXISTS":
        throw BlogErrors.slugAlreadyExists(err.slug ?? "");
      case "DRAFT_INCOMPLETE":
        throw BlogErrors.draftIncompleteForPublish([
          ...(err.missingFields ?? []),
        ]);
    }
  }
  throw err;
}
