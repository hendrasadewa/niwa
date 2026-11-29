import { createNiwaSsoClient } from "@niwa/auth/client";

export const TOKO_APP_ID = "toko";

export const tokoSsoClient = createNiwaSsoClient({
  appId: TOKO_APP_ID,
  authApiUrl: process.env.NEXT_PUBLIC_AUTH_API_URL,
  authWebUrl: process.env.NEXT_PUBLIC_AUTH_WEB_URL,
});
