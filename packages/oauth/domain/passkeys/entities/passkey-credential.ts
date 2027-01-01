export interface PasskeyCredential {
  readonly id: string;
  readonly userId: string;
  readonly publicKey: string;
  readonly counter: number;
  readonly transports: readonly string[];
  readonly deviceType: string;
  readonly backedUp: boolean;
  readonly name: string;
  readonly createdAt: number;
  readonly lastUsedAt: number | null;
}

export function resolvePasskeyLabel(
  requestedName: string | undefined,
  deviceType: string
): string {
  const trimmed = requestedName?.trim();
  if (trimmed) return trimmed;
  return deviceType === "multiDevice" ? "Synced Passkey" : "Security Key";
}

export function createPasskeyCredential(input: {
  readonly id: string;
  readonly userId: string;
  readonly publicKey: string;
  readonly counter: number;
  readonly transports?: readonly string[];
  readonly deviceType: string;
  readonly backedUp: boolean;
  readonly name: string;
  readonly createdAt: number;
  readonly lastUsedAt?: number | null;
}): PasskeyCredential {
  return Object.freeze({
    id: input.id,
    userId: input.userId,
    publicKey: input.publicKey,
    counter: input.counter,
    transports: Object.freeze([...(input.transports ?? [])]),
    deviceType: input.deviceType,
    backedUp: input.backedUp,
    name: input.name,
    createdAt: input.createdAt,
    lastUsedAt: input.lastUsedAt ?? null,
  });
}
