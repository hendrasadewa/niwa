import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidRedirectUri } from "../domain/sso/index.ts";

describe("SSO Domain", () => {
  it("prevents open redirects on redirect_uri validation", () => {
    const allowed = ["https://toko.hendrasadewa.com/auth/callback"];
    assert.equal(
      isValidRedirectUri("https://toko.hendrasadewa.com/auth/callback", allowed),
      true
    );
    assert.equal(
      isValidRedirectUri(
        "https://toko.hendrasadewa.com/auth/callback/done?x=1",
        allowed
      ),
      true
    );
    assert.equal(
      isValidRedirectUri("https://toko.hendrasadewa.com/auth/callback2", allowed),
      false
    );
    assert.equal(isValidRedirectUri("//evil.com/callback", allowed), false);
    assert.equal(
      isValidRedirectUri(
        "https://user:pass@toko.hendrasadewa.com/auth/callback",
        allowed
      ),
      false
    );
    assert.equal(isValidRedirectUri("javascript:alert(1)", allowed), false);
  });
});
