import {
  IdentityDomainError,
  type User,
  type UserRepository,
} from "../../domain/identity/index.ts";
import type { UserRoleRepository } from "../../domain/rbac/index.ts";
import {
  createRotatedRefreshToken,
  isRefreshTokenExpired,
  isRefreshTokenReused,
  SessionDomainError,
  type RefreshTokenRepository,
} from "../../domain/sessions/index.ts";
import type {
  AccessTokenSignerPort,
  AccessTokenSubject,
  AppPermissionMap,
  AppRoleMap,
  ClockPort,
  IdGeneratorPort,
  TokenGeneratorPort,
  TokenHasherPort,
} from "../../domain/shared/index.ts";

export interface RefreshSessionCommand {
  readonly refreshToken: string;
  readonly userAgent?: string | null;
  readonly accessTokenTtl: number;
  readonly refreshTokenTtl: number;
}

export interface RefreshSessionDeps {
  readonly userRepo: UserRepository;
  readonly userRoleRepo: UserRoleRepository;
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly tokenGenerator: TokenGeneratorPort;
  readonly tokenHasher: TokenHasherPort;
  readonly tokenSigner: AccessTokenSignerPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export interface RefreshSessionResult {
  readonly user: User;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresIn: number;
}

export async function executeRefreshSession(
  command: RefreshSessionCommand,
  deps: RefreshSessionDeps
): Promise<RefreshSessionResult> {
  const tokenHash = await deps.tokenHasher.hash(command.refreshToken);
  const existing = await deps.refreshTokenRepo.findByTokenHash(tokenHash);

  if (!existing) {
    throw new SessionDomainError(
      "REFRESH_TOKEN_INVALID",
      "Invalid refresh token"
    );
  }

  const now = deps.clock.nowSeconds();

  if (isRefreshTokenReused(existing)) {
    await deps.refreshTokenRepo.revokeFamily(existing.familyId, now);
    throw new SessionDomainError(
      "REFRESH_TOKEN_REUSED",
      "Refresh token reuse detected; session has been revoked"
    );
  }

  if (isRefreshTokenExpired(existing, now)) {
    await deps.refreshTokenRepo.revokeById(existing.id, now);
    throw new SessionDomainError(
      "REFRESH_TOKEN_EXPIRED",
      "Refresh token has expired"
    );
  }

  const nextRawToken = deps.tokenGenerator.generateRefreshToken();
  const nextTokenHash = await deps.tokenHasher.hash(nextRawToken);
  const nextToken = createRotatedRefreshToken(existing, {
    id: deps.ids.nextId(),
    tokenHash: nextTokenHash,
    expiresAt: now + command.refreshTokenTtl,
    userAgent: command.userAgent,
    now,
  });

  await deps.refreshTokenRepo.rotateAtomically(existing.id, nextToken, now);

  const user = await deps.userRepo.findById(existing.userId);
  if (!user || !user.isActive) {
    await deps.refreshTokenRepo.revokeAllForUser(existing.userId, now);
    throw new IdentityDomainError(
      "USER_INACTIVE_OR_MISSING",
      "User account is inactive or missing"
    );
  }

  const { appRoles, appPermissions } =
    await deps.userRoleRepo.getUserAppRolesAndPermissions(user.id);

  const subject: AccessTokenSubject = {
    id: user.id,
    email: user.email,
    name: user.name,
    whatsappNumber: user.whatsappNumber,
    isActive: user.isActive,
    emailVerifiedAt: user.emailVerifiedAt,
    appRoles,
    appPermissions,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };

  const accessToken = await deps.tokenSigner.sign(subject, {
    ttlSeconds: command.accessTokenTtl,
  });

  return {
    user,
    appRoles,
    appPermissions,
    accessToken,
    refreshToken: nextRawToken,
    expiresIn: command.accessTokenTtl,
  };
}
