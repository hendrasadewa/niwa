import {
  createUser,
  IdentityDomainError,
  type User,
  type UserRepository,
} from "../../domain/identity/index.ts";
import {
  resolvePublicRegistrationRoleNames,
  type RoleRepository,
  type UserRoleAssignment,
  type UserRoleRepository,
} from "../../domain/rbac/index.ts";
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

export interface RegisterUserCommand {
  readonly email: string;
  readonly password: string;
  readonly name: string;
  readonly whatsappNumber?: string;
  readonly appId?: string;
  readonly role?: string;
  readonly userAgent?: string | null;
  readonly accessTokenTtl: number;
  readonly refreshTokenTtl: number;
}

export interface RegisterUserDeps {
  readonly userRepo: UserRepository;
  readonly roleRepo: RoleRepository;
  readonly userRoleRepo: UserRoleRepository;
  readonly refreshTokenRepo: RefreshTokenRepository;
  readonly passwordHasher: PasswordHasherPort;
  readonly tokenGenerator: TokenGeneratorPort;
  readonly tokenHasher: TokenHasherPort;
  readonly tokenSigner: AccessTokenSignerPort;
  readonly ids: IdGeneratorPort;
  readonly clock: ClockPort;
}

export interface RegisterUserResult {
  readonly user: User;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresIn: number;
}

export async function executeRegisterUser(
  command: RegisterUserCommand,
  deps: RegisterUserDeps
): Promise<RegisterUserResult> {
  const normalizedEmail = normalizeEmail(command.email);
  const targetAppId = command.appId || "toko";

  const existing = await deps.userRepo.findByEmail(normalizedEmail);
  if (existing) {
    throw new IdentityDomainError(
      "EMAIL_ALREADY_REGISTERED",
      "Email is already registered"
    );
  }

  const now = deps.clock.nowSeconds();
  const userId = deps.ids.nextId();
  const passwordHash = await deps.passwordHasher.hash(command.password);

  const user = createUser({
    id: userId,
    email: normalizedEmail,
    passwordHash,
    name: command.name,
    whatsappNumber: command.whatsappNumber ?? "",
    isActive: true,
    createdAt: now,
    updatedAt: now,
  });

  await deps.userRepo.create(user);

  const roleNames = resolvePublicRegistrationRoleNames(
    targetAppId,
    command.role
  );
  const assignments: UserRoleAssignment[] = [];
  for (const roleName of roleNames) {
    const roleRecord = await deps.roleRepo.findByAppAndName(
      targetAppId,
      roleName
    );
    if (roleRecord) {
      assignments.push({
        userId,
        appId: roleRecord.appId,
        roleId: roleRecord.id,
      });
    }
  }
  await deps.userRoleRepo.assignRoles(assignments);

  const { appRoles, appPermissions } =
    await deps.userRoleRepo.getUserAppRolesAndPermissions(userId);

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

  const rawRefreshToken = deps.tokenGenerator.generateRefreshToken();
  const refreshTokenHash = await deps.tokenHasher.hash(rawRefreshToken);
  const refreshToken = createRefreshToken({
    id: deps.ids.nextId(),
    userId,
    familyId: deps.ids.nextId(),
    tokenHash: refreshTokenHash,
    expiresAt: now + command.refreshTokenTtl,
    userAgent: command.userAgent,
    createdAt: now,
  });
  await deps.refreshTokenRepo.create(refreshToken);

  return {
    user,
    appRoles,
    appPermissions,
    accessToken,
    refreshToken: rawRefreshToken,
    expiresIn: command.accessTokenTtl,
  };
}
