import {
  DEFAULT_JWT_ISSUER,
  verifyNiwaToken as verifySharedNiwaToken,
  type JwksFetcher,
} from "@niwa/auth/server";
import type { NiwaJwtPayload } from "../types/auth";
import { TOKO_APP_ID } from "./id";

export { DEFAULT_JWT_ISSUER, type JwksFetcher };

export interface VerifyNiwaTokenOptions {
  authApi?: JwksFetcher;
  authApiUrl?: string;
  issuer?: string;
  audience?: string;
}

export async function verifyNiwaToken(
  token: string,
  options: VerifyNiwaTokenOptions
): Promise<NiwaJwtPayload> {
  const payload = await verifySharedNiwaToken(token, {
    authApi: options.authApi,
    authApiUrl: options.authApiUrl || "https://auth.api.hendrasadewa.com",
    issuer: options.issuer || DEFAULT_JWT_ISSUER,
    audience: options.audience || TOKO_APP_ID,
  });
  return payload as unknown as NiwaJwtPayload;
}
