import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  executeCreateDraft,
  executeDeleteDraft,
  executeUpdateDraft,
} from "../application/index.ts";
import {
  assertDraftReadyForPublish,
  BlogDomainError,
  type Draft,
  type DraftRepository,
} from "../domain/drafts/index.ts";

describe("Blog Domain & Draft Use Cases", () => {
  it("deduplicates slugs on create, blocks slug conflicts on update, cleans up old covers, and validates publish readiness", async () => {
    const drafts = new Map<string, Draft>();
    const deletedMedia: string[] = [];
    let seq = 0;

    const draftRepo: DraftRepository = {
      async findById(id) {
        return drafts.get(id) ?? null;
      },
      async findBySlug(slug, excludeId) {
        for (const d of drafts.values()) {
          if (d.slug === slug && d.id !== excludeId) return d;
        }
        return null;
      },
      async create(d) {
        drafts.set(d.id, d);
      },
      async update(d) {
        drafts.set(d.id, d);
      },
      async delete(id) {
        drafts.delete(id);
      },
    };

    const mediaStorage = {
      async deleteObject(key: string) {
        deletedMedia.push(key);
      },
    };
    const ids = { nextId: () => `draft_${++seq}` };
    const clock = { nowSeconds: () => 1_700_000_000, nowMillis: () => 1_700_000_000_000 };

    const d1 = await executeCreateDraft(
      { authorId: "u1", title: "Hello World", coverImageKey: "covers/old.webp" },
      { draftRepo, ids, clock }
    );
    assert.equal(d1.slug, "hello-world");

    const d2 = await executeCreateDraft(
      { authorId: "u1", title: "Hello World" },
      { draftRepo, ids, clock }
    );
    assert.notEqual(d2.slug, d1.slug);

    // Slug conflict on update
    await assert.rejects(
      () =>
        executeUpdateDraft(
          { id: d2.id, slug: "hello-world" },
          { draftRepo, mediaStorage, clock }
        ),
      (err: unknown) =>
        err instanceof BlogDomainError && err.code === "SLUG_ALREADY_EXISTS"
    );

    // Updating cover deletes old cover
    await executeUpdateDraft(
      { id: d1.id, coverImageKey: "covers/new.webp" },
      { draftRepo, mediaStorage, clock }
    );
    assert.deepEqual(deletedMedia, ["covers/old.webp"]);

    // Incomplete draft cannot be published
    assert.throws(
      () => assertDraftReadyForPublish(d1),
      (err: unknown) =>
        err instanceof BlogDomainError &&
        err.code === "DRAFT_INCOMPLETE" &&
        err.missingFields?.includes("markdown")
    );

    // Deleting draft deletes current cover
    await executeDeleteDraft({ id: d1.id }, { draftRepo, mediaStorage });
    assert.deepEqual(deletedMedia, ["covers/old.webp", "covers/new.webp"]);
  });
});
