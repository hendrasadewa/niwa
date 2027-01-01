import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertCanLeaveLibrary,
  assertCanTransferOwnership,
  assertInviteUsable,
  assertLibraryDeletable,
  createLibrary,
  createLibraryInvite,
  evaluateInviteState,
  LibraryDomainError,
} from "../domain/libraries/index.ts";
import {
  assertValidReadingProgress,
  computeReadingPercentage,
  ReadingDomainError,
} from "../domain/reading/index.ts";
import { slugifyLibraryName } from "../domain/shared/index.ts";

describe("Pustaka Domain", () => {
  it("enforces library delete, leave, ownership transfer, and invite invariants", () => {
    const now = 1_700_000_000;
    const lib = createLibrary({
      id: "lib_1",
      name: "Home Library",
      slug: slugifyLibraryName("Home Library"),
      ownerId: "owner-1",
      ownerName: "Hendra",
      createdAt: now,
    });
    assert.equal(lib.slug, "home-library");

    assert.throws(
      () => assertLibraryDeletable(2),
      (err: unknown) =>
        err instanceof LibraryDomainError && err.code === "LIBRARY_NOT_EMPTY"
    );
    assert.doesNotThrow(() => assertLibraryDeletable(0));

    assert.throws(
      () => assertCanLeaveLibrary("owner"),
      (err: unknown) =>
        err instanceof LibraryDomainError &&
        err.code === "CANNOT_LEAVE_AS_OWNER"
    );
    assert.doesNotThrow(() => assertCanLeaveLibrary("member"));

    assert.throws(
      () => assertCanTransferOwnership(lib, "owner-1"),
      (err: unknown) =>
        err instanceof LibraryDomainError &&
        err.code === "CANNOT_TRANSFER_TO_SELF"
    );

    const maxedInvite = createLibraryInvite({
      id: "inv_1",
      libraryId: lib.id,
      code: "CODE1",
      createdBy: "owner-1",
      maxUses: 1,
      usesCount: 1,
      createdAt: now,
    });
    assert.deepEqual(evaluateInviteState(maxedInvite, now), {
      active: false,
      reason: "max_uses",
    });
    assert.throws(
      () => assertInviteUsable(maxedInvite, now),
      (err: unknown) =>
        err instanceof LibraryDomainError &&
        err.code === "INVITE_MAX_USES_REACHED"
    );
  });

  it("validates reading progress bounds and percentage calculation", () => {
    assert.throws(
      () => assertValidReadingProgress(250, 200),
      (err: unknown) =>
        err instanceof ReadingDomainError &&
        err.code === "PROGRESS_EXCEEDS_TOTAL_PAGES"
    );
    assert.equal(computeReadingPercentage(100, 200), 50);
    assert.equal(computeReadingPercentage(0, 0), 0);
  });
});
