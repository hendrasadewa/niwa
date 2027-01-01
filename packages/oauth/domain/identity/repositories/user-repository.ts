import type { User } from "../entities/user.ts";

export interface UserRepository {
  findById(userId: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(user: User): Promise<void>;
  updateProfile(
    userId: string,
    patch: { readonly name: string; readonly whatsappNumber: string; readonly updatedAt: number }
  ): Promise<void>;
  updatePassword(
    userId: string,
    patch: { readonly passwordHash: string; readonly updatedAt: number }
  ): Promise<void>;
  updateStatus(
    userId: string,
    patch: { readonly isActive: boolean; readonly updatedAt: number }
  ): Promise<void>;
  markEmailVerified(
    userId: string,
    patch: { readonly emailVerifiedAt: number; readonly updatedAt: number }
  ): Promise<void>;
}
