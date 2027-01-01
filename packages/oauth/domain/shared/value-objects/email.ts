export interface Email {
  readonly value: string;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function createEmail(raw: string): Email {
  const value = normalizeEmail(raw);
  if (!value || !value.includes("@")) {
    throw new Error("Invalid email address");
  }
  return Object.freeze({ value });
}

export function emailsEqual(a: Email, b: Email): boolean {
  return a.value === b.value;
}

/**
 * Masks an email address while preserving enough context for recognition.
 * Example: "hendra.sadewa@gmail.com" -> "he***@gmail.com"
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "";
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return "***";

  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  if (!domain) return "***";

  if (local.includes("***")) {
    return trimmed;
  }

  const visibleCount = local.length <= 2 ? 1 : 2;
  return `${local.slice(0, visibleCount)}***@${domain}`;
}
