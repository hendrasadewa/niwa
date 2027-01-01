import {
  IdentityDomainError,
  type User,
  type UserRepository,
} from "../../domain/identity/index.ts";
import type { UserRoleRepository } from "../../domain/rbac/index.ts";
import {
  createRefreshToken,
  type RefreshTokenRepository,
} from "../../domain/sessions/index.ts";
import {
  normalizeEmail,
  type AccessTokenSignerPort,
  type AccessTokenSubject,
  type AppPermissionMap,
  type AppRoleMap,
  type ClockPort,
  type IdGeneratorPort,
  type PasswordHasherPort,
  type TokenGeneratorPort,
  type TokenHasherPort,
} from "../../domain/shared/index.ts";

// Constant dummy PBKDF2 hash used to equalize login response timing when the
// requested account does not exist or is inactive.
const DUMMY_PASSWORD_HASH =
  "pbkdf2:100000:00000000000000000000000000000000:0000000000000000000000000000000000000000000000000000000000000000";

export interface LoginWithPasswordCommand {
  readonly email: string;
  readonly password: string;
  readonly userAgent?: string | null;
  readonly accessTokenTtl: number;
  readonly refreshTokenTtl: number;
}

export interface LoginWithPasswordDeps {
  readonly userRepo: UserRepository;
  readonly userRoleRepo: UserRoleRepository;
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly passwordHasher: PasswordHasherPort;
  readonly tokenGenerator: TokenGeneratorPort;
  readonly tokenHasher: TokenHasherPort;
  readonly tokenSigner: AccessTokenSignerPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export interface LoginWithPasswordResult {
  readonly user: User;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresIn: number;
}

export async function executeLoginWithPassword(
  command: LoginWithPasswordCommand,
  deps: LoginWithPasswordDeps
): Promise<LoginWithPasswordResult> {
  const normalizedEmail = normalizeEmail(command.email);
  const user = await deps.userRepo.findByEmail(normalizedEmail);

  if (!user || !user.isActive) {
    await deps.passwordHasher.verify(command.password, DUMMY_PASSWORD_HASH);
    throw new IdentityDomainError(
      "INVALID_CREDENTIALS",
      "Invalid email or password"
    );
  }

  const isValid = await deps.passwordHasher.verify(
    command.password,
    user.passwordHash
  );
  if (!isValid) {
    throw new IdentityDomainError(
      "INVALID_CREDENTIALS",
      "Invalid email or password"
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

  const now = deps.clock.nowSeconds();
  const rawRefreshToken = deps.tokenGenerator.generateRefreshToken();
  const refreshTokenHash = await deps.tokenHasher.hash(rawRefreshToken);
  await deps.refreshTokenRepo.create(
    createRefreshToken({
      id: deps.ids.nextId(),
      userId: user.id,
      familyId: deps.ids.nextId(),
      tokenHash: refreshTokenHash,
      expiresAt: now + command.refreshTokenTtl,
      userAgent: command.userAgent,
      createdAt: now,
    })
  );

  return {
    user,
    appRoles,
    appPermissions,
    accessToken,
    refreshToken: rawRefreshToken,
    expiresIn: command.accessTokenTtl,
  };
}
