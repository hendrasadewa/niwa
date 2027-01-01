export const DEFAULT_GRANTED_SCOPES: readonly string[] = Object.freeze([
  "profile",
  "email",
  "roles",
]);

export interface UserAppConsent {
  readonly userId: string;
  readonly appId: string;
  readonly grantedScopes: readonly string[];
  readonly consentedAt: number;
  readonly revokedAt: number | null;
}

export function createUserAppConsent(input: {
  readonly userId: string;
  readonly appId: string;
  readonly grantedScopes?: readonly string[];
  readonly consentedAt: number;
  readonly revokedAt?: number | null;
}): UserAppConsent {
  return Object.freeze({
    userId: input.userId,
    appId: input.appId,
    grantedScopes: Object.freeze([
      ...(input.grantedScopes ?? DEFAULT_GRANTED_SCOPES),
    ]),
    consentedAt: input.consentedAt,
    revokedAt: input.revokedAt ?? null,
  });
}

export function isConsentActive(
  consent: UserAppConsent | null | undefined
): boolean {
  return Boolean(consent && consent.revokedAt === null);
}
