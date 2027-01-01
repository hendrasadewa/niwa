import type {
  PasskeyCredential,
  PasskeyRepository,
} from "../../domain/passkeys/index.ts";
import { ApplicationError } from "../errors.ts";

export interface RenamePasskeyCommand {
  readonly userId: string;
  readonly passkeyId: string;
  readonly name: string;
}

export interface RenamePasskeyDeps {
  readonly passkeyRepo: PasskeyRepository;
}

export async function executeRenamePasskey(
  command: RenamePasskeyCommand,
  deps: RenamePasskeyDeps
): Promise<PasskeyCredential> {
  const updated = await deps.passkeyRepo.renameCredentialForUser(
    command.passkeyId,
    command.userId,
    command.name
  );
  if (!updated) {
    throw new ApplicationError("PASSKEY_NOT_FOUND", "Passkey not found");
  }

  const row = await deps.passkeyRepo.findCredentialByIdAndUser(
    command.passkeyId,
    command.userId
  );
  if (!row) {
    throw new ApplicationError("PASSKEY_NOT_FOUND", "Passkey not found");
  }

  return row;
}
