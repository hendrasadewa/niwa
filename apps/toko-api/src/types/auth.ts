export type RoleName = "admin" | "seller";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  whatsapp_number: string;
  roles: RoleName[];
  permissions: string[];
  created_at: number;
}

export interface NiwaJwtPayload {
  sub: string;
  email: string;
  name: string;
  whatsapp_number?: string;
  roles?: string[];
  permissions?: string[];
  app_roles?: Record<string, string[]>;
  app_permissions?: Record<string, string[]>;
  iat: number;
  exp: number;
  created_at?: number;
}
