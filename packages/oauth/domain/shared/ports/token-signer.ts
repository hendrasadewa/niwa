export type AppRoleMap = Record<string, string[]>;
export type AppPermissionMap = Record<string, string[]>;

export interface AccessTokenSubject {
  readonly id: string;
  readonly email: string;
  readonly name: string;
  readonly whatsappNumber: string;
  readonly isActive: boolean;
  readonly emailVerifiedAt: number | null;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface SignAccessTokenOptions {
  readonly ttlSeconds: number;
  readonly appId?: string;
  readonly sessionId?: string;
  readonly amr?: readonly string[];
  readonly emailVerified?: boolean;
}

export interface AccessTokenSignerPort {
  sign(
    subject: AccessTokenSubject,
    options: SignAccessTokenOptions
  ): Promise<string>;
}
