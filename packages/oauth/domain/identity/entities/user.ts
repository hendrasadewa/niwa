import { normalizeEmail } from "../../shared/index.ts";
import { IdentityDomainError } from "../errors.ts";

export interface User {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly name: string;
  readonly whatsappNumber: string;
  readonly isActive: boolean;
  readonly emailVerifiedAt: number | null;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export function createUser(input: {
  readonly id: string;
  readonly email: string;
  readonly passwordHash: string;
  readonly name: string;
  readonly whatsappNumber?: string;
  readonly isActive?: boolean;
  readonly emailVerifiedAt?: number | null;
  readonly createdAt: number;
  readonly updatedAt?: number;
}): User {
  return Object.freeze({
    id: input.id,
    email: normalizeEmail(input.email),
    passwordHash: input.passwordHash,
    name: input.name,
    whatsappNumber: input.whatsappNumber ?? "",
    isActive: input.isActive ?? true,
    emailVerifiedAt: input.emailVerifiedAt ?? null,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt ?? input.createdAt,
  });
}

export function assertUserActive(
  user: User | null | undefined,
  message = "User not found or inactive"
): User {
  if (!user || !user.isActive) {
    throw new IdentityDomainError("USER_INACTIVE_OR_MISSING", message);
  }
  return user;
}

export function updateUserProfile(
  user: User,
  input: {
    readonly name?: string;
    readonly whatsappNumber?: string;
    readonly now: number;
  }
): User {
  return Object.freeze({
    ...user,
    name: input.name ?? user.name,
    whatsappNumber: input.whatsappNumber ?? user.whatsappNumber,
    updatedAt: input.now,
  });
}

export function changeUserPassword(
  user: User,
  input: { readonly passwordHash: string; readonly now: number }
): User {
  return Object.freeze({
    ...user,
    passwordHash: input.passwordHash,
    updatedAt: input.now,
  });
}

export function markUserEmailVerified(user: User, now: number): User {
  if (user.emailVerifiedAt !== null) {
    return user;
  }
  return Object.freeze({
    ...user,
    emailVerifiedAt: now,
    updatedAt: now,
  });
}

export function setUserActiveStatus(
  user: User,
  input: { readonly callerId: string; readonly isActive: boolean; readonly now: number }
): User {
  if (user.id === input.callerId && !input.isActive) {
    throw new IdentityDomainError(
      "CANNOT_DEACTIVATE_SELF",
      "You cannot deactivate your own administrator account"
    );
  }
  return Object.freeze({
    ...user,
    isActive: input.isActive,
    updatedAt: input.now,
  });
}
