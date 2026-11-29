import type { Database } from "../db";
import type { AuthUser, NiwaJwtPayload } from "./auth";

export interface Bindings {
  DB: D1Database;
  BUCKET: R2Bucket;
  AUTH_API?: Fetcher;
  AUTH_API_URL?: string;
  JWT_ISSUER?: string;
  ALLOWED_ORIGINS?: string;
  TOKO_API_PUBLIC_URL?: string;
}

export interface Variables {
  db: Database;
  user?: AuthUser;
  jwtPayload?: NiwaJwtPayload;
  authToken?: string;
}

export interface AppEnv {
  Bindings: Bindings;
  Variables: Variables;
}
