import type {
  Library,
  LibraryInvite,
  LibraryMember,
} from "../entities/library.ts";

export interface LibraryRepository {
  findById(id: string): Promise<Library | null>;
  findBySlug(slug: string): Promise<Library | null>;
  create(library: Library): Promise<void>;
  update(library: Library): Promise<void>;
  deleteById(id: string): Promise<void>;
  transferOwnershipAtomic(input: {
    readonly libraryId: string;
    readonly previousOwnerId: string;
    readonly previousOwnerName: string;
    readonly newOwnerId: string;
    readonly newOwnerName: string;
    readonly previousOwnerMemberId: string;
    readonly now: number;
  }): Promise<void>;
}

export interface LibraryMemberRepository {
  findByLibraryAndUser(
    libraryId: string,
    userId: string
  ): Promise<LibraryMember | null>;
  deleteByLibraryAndUser(libraryId: string, userId: string): Promise<void>;
}

export interface LibraryInviteRepository {
  findById(id: string): Promise<LibraryInvite | null>;
  findByCode(code: string): Promise<LibraryInvite | null>;
  create(invite: LibraryInvite): Promise<void>;
  revoke(id: string, revokedAt: number): Promise<void>;
  acceptInviteAtomic(input: {
    readonly inviteId: string;
    readonly member: LibraryMember;
  }): Promise<void>;
}
