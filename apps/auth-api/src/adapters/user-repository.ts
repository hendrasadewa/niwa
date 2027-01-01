import {
  createUser,
  type User,
  type UserRepository,
} from "@niwa/oauth/domain/identity";
import type { UserRecord, UserRepo } from "../repositories/users";

export function toDomainUser(row: UserRecord): User {
  return createUser({
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    name: row.name,
    whatsappNumber: row.whatsapp_number,
    isActive: row.is_active,
    emailVerifiedAt: row.email_verified_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  });
}

export function createDrizzleUserRepository(
  userRepo: UserRepo
): UserRepository {
  return {
    async findById(userId: string): Promise<User | null> {
      const row = await userRepo.findById(userId);
      return row ? toDomainUser(row) : null;
    },

    async findByEmail(email: string): Promise<User | null> {
      const row = await userRepo.findByEmail(email);
      return row ? toDomainUser(row) : null;
    },

    async create(user: User): Promise<void> {
      await userRepo.create({
        id: user.id,
        email: user.email,
        password_hash: user.passwordHash,
        name: user.name,
        whatsapp_number: user.whatsappNumber,
        is_active: user.isActive,
        email_verified_at: user.emailVerifiedAt,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
      });
    },

    async updateProfile(userId, patch): Promise<void> {
      await userRepo.updateProfile(userId, {
        name: patch.name,
        whatsapp_number: patch.whatsappNumber,
        updated_at: patch.updatedAt,
      });
    },

    async updatePassword(userId, patch): Promise<void> {
      await userRepo.updatePassword(userId, {
        password_hash: patch.passwordHash,
        updated_at: patch.updatedAt,
      });
    },

    async updateStatus(userId, patch): Promise<void> {
      await userRepo.updateStatus(userId, {
        is_active: patch.isActive,
        updated_at: patch.updatedAt,
      });
    },

    async markEmailVerified(userId, patch): Promise<void> {
      await userRepo.markEmailVerified(userId, {
        email_verified_at: patch.emailVerifiedAt,
        updated_at: patch.updatedAt,
      });
    },
  };
}
