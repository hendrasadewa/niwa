export interface PhoneNumber {
  readonly value: string;
}

export function createPhoneNumber(raw: string | undefined | null): PhoneNumber {
  return Object.freeze({ value: (raw ?? "").trim() });
}

/**
 * Masks a phone / WhatsApp number, keeping only the leading prefix and last 3 digits.
 * Example: "08123456789" -> "0812****789"
 */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const trimmed = phone.trim();
  if (!trimmed) return "";
  if (trimmed.includes("****")) return trimmed;

  if (trimmed.length <= 5) {
    return "****";
  }
  if (trimmed.length <= 7) {
    return `${trimmed.slice(0, 2)}****${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 4)}****${trimmed.slice(-3)}`;
}
