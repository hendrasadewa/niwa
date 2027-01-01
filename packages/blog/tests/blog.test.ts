import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertDraftReadyForPublish,
  BlogDomainError,
  createDraft,
  updateDraft,
} from "../domain/drafts/index.ts";
import { slugify } from "../domain/shared/index.ts";

describe("Blog Domain", () => {
  it("creates, updates, and validates draft publish readiness", () => {
    const now = 1_700_000_000;
    const draft = createDraft({
      id: "draft_1",
      authorId: "u1",
      title: "Hello World",
      slug: slugify("Hello World"),
      coverImageKey: "covers/old.webp",
      createdAt: now,
      updatedAt: now,
    });
    assert.equal(draft.slug, "hello-world");

    // Incomplete draft cannot be published
    assert.throws(
      () => assertDraftReadyForPublish(draft),
      (err: unknown) =>
        err instanceof BlogDomainError &&
        err.code === "DRAFT_INCOMPLETE" &&
        err.missingFields?.includes("markdown")
    );

    const completed = updateDraft(draft, {
      markdown: "# Hello\n\nBody text.",
      now: now + 60,
    });
    assert.doesNotThrow(() => assertDraftReadyForPublish(completed));
  });
});
