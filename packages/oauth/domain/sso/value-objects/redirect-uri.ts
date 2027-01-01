import { SsoDomainError } from "../errors.ts";

/**
 * Strictly validates a post-login / post-consent redirect_uri against an app's
 * registered allowed_redirect_uris to prevent open redirects.
 */
export function isValidRedirectUri(
  redirectUri: string,
  allowedRedirectUris: readonly string[]
): boolean {
  if (!redirectUri || redirectUri.startsWith("//")) {
    return false;
  }

  let target: URL;
  try {
    target = new URL(redirectUri);
  } catch {
    return false;
  }

  if (target.protocol !== "https:" && target.protocol !== "http:") {
    return false;
  }

  if (target.username || target.password) {
    return false;
  }

  if (target.pathname.startsWith("//")) {
    return false;
  }

  for (const allowedRaw of allowedRedirectUris) {
    let allowed: URL;
    try {
      allowed = new URL(allowedRaw);
    } catch {
      continue;
    }

    if (target.origin !== allowed.origin) {
      continue;
    }

    const allowedPath = allowed.pathname.replace(/\/+$/, "");
    if (!allowedPath || allowedPath === "") {
      return true;
    }

    if (
      target.pathname === allowedPath ||
      target.pathname.startsWith(`${allowedPath}/`)
    ) {
      return true;
    }
  }

  return false;
}

export function assertValidRedirectUri(
  redirectUri: string,
  allowedRedirectUris: readonly string[]
): void {
  if (!isValidRedirectUri(redirectUri, allowedRedirectUris)) {
    throw new SsoDomainError(
      "INVALID_REDIRECT_URI",
      "Redirect URI is not allowed for this application"
    );
  }
}
