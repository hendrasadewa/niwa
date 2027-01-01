import {
  updateUserProfile,
  type User,
  type UserRepository,
} from "../../domain/identity/index.ts";
import type { UserRoleRepository } from "../../domain/rbac/index.ts";
import type {
  AppPermissionMap,
  AppRoleMap,
  ClockPort,
} from "../../domain/shared/index.ts";

export interface UpdateProfileCommand {
  readonly userId: string;
  readonly currentName: string;
  readonly currentWhatsappNumber: string;
  readonly name?: string;
  readonly whatsappNumber?: string;
}

export interface UpdateProfileDeps {
  readonly userRepo: UserRepository;
  readonly userRoleRepo: UserRoleRepository;
  readonly clock: ClockPort;
}

export interface UpdateProfileResult {
  readonly name: string;
  readonly whatsappNumber: string;
  readonly updatedAt: number;
  readonly appRoles: AppRoleMap;
  readonly appPermissions: AppPermissionMap;
}

export async function executeUpdateProfile(
  command: UpdateProfileCommand,
  deps: UpdateProfileDeps
): Promise<UpdateProfileResult> {
  const now = deps.clock.nowSeconds();
  const nextName = command.name ?? command.currentName;
  const nextWhatsapp = command.whatsappNumber ?? command.currentWhatsappNumber;

  const existing = await deps.userRepo.findById(command.userId);
  const updated: Pick<User, "name" | "whatsappNumber" | "updatedAt"> = existing
    ? updateUserProfile(existing, {
        name: nextName,
        whatsappNumber: nextWhatsapp,
        now,
      })
    : {
        name: nextName,
        whatsappNumber: nextWhatsapp,
        updatedAt: now,
      };

  await deps.userRepo.updateProfile(command.userId, {
    name: updated.name,
    whatsappNumber: updated.whatsappNumber,
    updatedAt: updated.updatedAt,
  });

  const { appRoles, appPermissions } =
    await deps.userRoleRepo.getUserAppRolesAndPermissions(command.userId);

  return {
    name: updated.name,
    whatsappNumber: updated.whatsappNumber,
    updatedAt: updated.updatedAt,
    appRoles,
    appPermissions,
  };
}
