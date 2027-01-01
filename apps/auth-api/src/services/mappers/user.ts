import type { User } from "@niwa/oauth/domain/identity";
import { maskEmail, maskPhone } from "@niwa/oauth/domain/shared";
import type { UserRecord } from "../../repositories/users";
import type {
  AppPermissionMap,
  AppRoleMap,
  AuthUserResponse,
} from "../../types/auth";

export function toAuthUserResponseFromDomain(
  user: User,
  app_roles: AppRoleMap,
  app_permissions: AppPermissionMap,
  options?: { readonly maskPii?: boolean }
): AuthUserResponse {
  return {
    id: user.id,
    email: options?.maskPii ? maskEmail(user.email) : user.email,
    name: user.name,
    whatsapp_number: options?.maskPii
      ? maskPhone(user.whatsappNumber)
      : user.whatsappNumber,
    is_active: user.isActive,
    email_verified_at: user.emailVerifiedAt,
    app_roles,
    app_permissions,
    created_at: user.createdAt,
    updated_at: user.updatedAt,
  };
}

export function toAuthUserResponseFromRecord(
  record: UserRecord,
  app_roles: AppRoleMap,
  app_permissions: AppPermissionMap,
  options?: { readonly maskPii?: boolean }
): AuthUserResponse {
  return {
    id: record.id,
    email: options?.maskPii ? maskEmail(record.email) : record.email,
    name: record.name,
    whatsapp_number: options?.maskPii
      ? maskPhone(record.whatsapp_number)
      : record.whatsapp_number,
    is_active: record.is_active,
    email_verified_at: record.email_verified_at ?? null,
    app_roles,
    app_permissions,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}
