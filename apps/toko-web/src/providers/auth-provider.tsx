"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useNiwaSsoSession } from "@niwa/auth/react";
import type { SsoUserPayload } from "@niwa/auth/types";
import type { StoreDto } from "@niwa/toko-validators";
import {
  apiClient,
  clearAuthToken,
  getAuthToken,
  setOnUnauthorizedHandler,
} from "@/lib/api";
import { TOKO_APP_ID, tokoSsoClient } from "@/lib/sso";

export interface TokoUser {
  id: string;
  name: string;
  email: string;
  whatsapp_number: string;
  roles: string[];
  permissions: string[];
  created_at: number;
}

interface MeResponse {
  user: TokoUser;
  stores: StoreDto[];
}

const ACTIVE_STORE_KEY = "toko:active-store-id";

export interface AuthContextValue {
  user: TokoUser | null;
  token: string | null;
  ownedStores: StoreDto[];
  activeStore: StoreDto | null;
  setActiveStoreId: (storeId: string) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithSso: (redirectUri?: string) => void;
  registerWithSso: (redirectUri?: string) => void;
  logout: () => void;
  refreshProfile: () => Promise<MeResponse | null>;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(
  undefined
);

function mapFallbackUser(ssoUser: SsoUserPayload): TokoUser {
  return {
    id: ssoUser.id,
    name: ssoUser.name,
    email: ssoUser.email,
    whatsapp_number: ssoUser.whatsapp_number,
    roles: ssoUser.app_roles[TOKO_APP_ID] ?? [],
    permissions: ssoUser.app_permissions[TOKO_APP_ID] ?? [],
    created_at: ssoUser.created_at,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [user, setUser] = React.useState<TokoUser | null>(null);
  const [ownedStores, setOwnedStores] = React.useState<StoreDto[]>([]);
  const [activeStoreId, setActiveStoreIdState] = React.useState<string | null>(
    null
  );

  const setActiveStoreId = React.useCallback((storeId: string) => {
    setActiveStoreIdState(storeId);
    try {
      window.localStorage.setItem(ACTIVE_STORE_KEY, storeId);
    } catch {
      // ignore
    }
  }, []);

  const syncProfileState = React.useCallback((profile: MeResponse) => {
    setUser(profile.user);
    const stores = profile.stores ?? [];
    setOwnedStores(stores);
    if (stores.length > 0) {
      let saved: string | null = null;
      try {
        saved = window.localStorage.getItem(ACTIVE_STORE_KEY);
      } catch {
        // ignore
      }
      const match = stores.find((s) => s.id === saved);
      setActiveStoreIdState(match ? match.id : stores[0]!.id);
    } else {
      setActiveStoreIdState(null);
    }
  }, []);

  const hydrateProfile = React.useCallback(
    async (fallbackUser?: TokoUser): Promise<MeResponse | null> => {
      try {
        const res = await apiClient.get<MeResponse>("/api/v1/me", {
          skipAuthRedirect: true,
        });
        syncProfileState(res);
        return res;
      } catch {
        if (fallbackUser) {
          const fallback: MeResponse = { user: fallbackUser, stores: [] };
          syncProfileState(fallback);
          return fallback;
        }
        return null;
      }
    },
    [syncProfileState]
  );

  const sso = useNiwaSsoSession({
    client: tokoSsoClient,
    pathname,
    protectedPrefixes: ["/admin"],
    postLogoutRedirect: "home",
    onAuthenticated: async ({ user: ssoUser }) => {
      await hydrateProfile(mapFallbackUser(ssoUser));
    },
    onCleared: () => {
      clearAuthToken();
      setUser(null);
      setOwnedStores([]);
      setActiveStoreIdState(null);
      queryClient.clear();
    },
  });

  React.useEffect(() => {
    setOnUnauthorizedHandler(() => {
      sso.clearLocalSession();
    });
    return () => setOnUnauthorizedHandler(null);
  }, [sso.clearLocalSession]);

  const refreshProfile = React.useCallback(async () => {
    const activeToken = getAuthToken();
    if (!activeToken) {
      const { user: ssoUser } = await sso.syncSession({
        redirectOnConsent: false,
      });
      return ssoUser ? hydrateProfile(mapFallbackUser(ssoUser)) : null;
    }
    return hydrateProfile();
  }, [hydrateProfile, sso.syncSession]);

  const activeStore = React.useMemo(() => {
    if (ownedStores.length === 0) return null;
    return (
      ownedStores.find((s) => s.id === activeStoreId) ?? ownedStores[0] ?? null
    );
  }, [ownedStores, activeStoreId]);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      token: sso.token,
      ownedStores,
      activeStore,
      setActiveStoreId,
      isAuthenticated: Boolean(sso.token && user),
      isLoading: sso.isLoading,
      loginWithSso: sso.loginWithSso,
      registerWithSso: sso.registerWithSso,
      logout: sso.logout,
      refreshProfile,
    }),
    [
      user,
      sso.token,
      ownedStores,
      activeStore,
      setActiveStoreId,
      sso.isLoading,
      sso.loginWithSso,
      sso.registerWithSso,
      sso.logout,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
