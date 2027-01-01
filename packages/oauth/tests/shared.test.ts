import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createEmail,
  createExpiryWindow,
  createPhoneNumber,
  emailsEqual,
  isExpiredAt,
  maskEmail,
  maskPhone,
  normalizeEmail,
} from "../domain/shared/index.ts";

describe("Shared Kernel Value Objects", () => {
  it("normalizes and compares emails", () => {
    const a = createEmail("  Hendra@Example.COM ");
    const b = createEmail("hendra@example.com");
    assert.equal(a.value, "hendra@example.com");
    assert.equal(normalizeEmail("User@Test.ID"), "user@test.id");
    assert.equal(emailsEqual(a, b), true);
    assert.throws(() => createEmail("invalid-email"));
  });

  it("masks emails and phone numbers safely", () => {
    assert.equal(maskEmail("hendra.sadewa@gmail.com"), "he***@gmail.com");
    assert.equal(maskEmail("ab@gmail.com"), "a***@gmail.com");
    assert.equal(maskEmail("he***@gmail.com"), "he***@gmail.com");
    assert.equal(maskPhone("08123456789"), "0812****789");
    assert.equal(maskPhone("12345"), "****");
    assert.equal(createPhoneNumber(" 0812 ").value, "0812");
  });

  it("checks expiry windows", () => {
    const win = createExpiryWindow(1000, 300);
    assert.equal(win.expiresAt, 1300);
    assert.equal(isExpiredAt(win.expiresAt, 1299), false);
    assert.equal(isExpiredAt(win.expiresAt, 1300), true);
    assert.throws(() => createExpiryWindow(1000, 0));
  });
});
