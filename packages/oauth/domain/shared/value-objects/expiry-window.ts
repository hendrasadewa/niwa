export interface ExpiryWindow {
  readonly createdAt: number;
  readonly expiresAt: number;
}

export function createExpiryWindow(
  createdAt: number,
  ttlSeconds: number
): ExpiryWindow {
  if (!Number.isFinite(createdAt) || !Number.isFinite(ttlSeconds) || ttlSeconds <= 0) {
    throw new Error("Invalid expiry window");
  }
  return Object.freeze({
    createdAt,
    expiresAt: createdAt + ttlSeconds,
  });
}

export function isExpiredAt(expiresAt: number, nowSeconds: number): boolean {
  return expiresAt <= nowSeconds;
}
