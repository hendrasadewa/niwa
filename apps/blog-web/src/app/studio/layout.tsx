"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  FileText,
  LogOut,
  RefreshCw,
  Settings,
  ShieldAlert,
} from "lucide-react";
import { ColorSchemeToggle, FullPageLoader } from "@niwa/ui/components";
import { toast } from "@niwa/ui/hooks";
import { Button } from "@niwa/ui/primitives";
import {
  AppHeader,
  AppShell,
  AuthGateCard,
  PillNav,
  PillNavItem,
} from "@niwa/ui/templates";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

export default function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isAdmin, isLoading, loginWithSso, logout } =
    useAuth();

  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(
        `/login?redirect=${encodeURIComponent(pathname || "/studio")}`
      );
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  const refreshCacheMutation = useMutation({
    mutationFn: () =>
      apiClient.post<{ publicationUri: string | null; postCount: number }>(
        "/api/v1/studio/cache/refresh",
        {}
      ),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["studio"] });
      toast({
        title: "PDS cache refreshed",
        description: `Synced ${data.postCount} published post(s) from ATProto.`,
      });
    },
    onError: (err) => {
      toast({
        variant: "destructive",
        title: "Cache refresh failed",
        description: formatApiErrorMessage(err),
      });
    },
  });

  if (isLoading || !isAuthenticated) {
    return <FullPageLoader label="Checking Niwa Studio session..." />;
  }

  if (!isAdmin) {
    return (
      <AuthGateCard
        fullScreen
        icon={<ShieldAlert className="h-5 w-5" />}
        title="Studio Access Restricted"
        description={
          <>
            Signed in as{" "}
            <span className="font-medium text-foreground">{user?.email}</span>,
            which does not have the{" "}
            <code className="rounded bg-muted px-1 py-0.5">admin</code> role for{" "}
            <code className="rounded bg-muted px-1 py-0.5">blog</code>.
          </>
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/">Back to Blog</Link>
            </Button>
            <Button variant="secondary" onClick={() => loginWithSso("/studio")}>
              Switch Account
            </Button>
          </>
        }
      />
    );
  }

  return (
    <AppShell
      maxWidth="6xl"
      header={
        <AppHeader
          maxWidth="6xl"
          brand={
            <Link
              href="/studio"
              className="font-serif text-base font-semibold text-foreground"
            >
              Blog Studio
            </Link>
          }
          nav={
            <PillNav label="Studio navigation">
              <PillNavItem active={pathname === "/studio"} size="sm" asChild>
                <Link href="/studio">
                  <FileText className="h-3.5 w-3.5" />
                  <span>Posts</span>
                </Link>
              </PillNavItem>
              <PillNavItem
                active={pathname === "/studio/settings"}
                size="sm"
                asChild
              >
                <Link href="/studio/settings">
                  <Settings className="h-3.5 w-3.5" />
                  <span>Publication</span>
                </Link>
              </PillNavItem>
            </PillNav>
          }
          actions={
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => refreshCacheMutation.mutate()}
                disabled={refreshCacheMutation.isPending}
                title="Sync published records from ATProto PDS"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${
                    refreshCacheMutation.isPending ? "animate-spin" : ""
                  }`}
                />
                <span className="hidden sm:inline">Sync PDS</span>
              </Button>

              <Button size="sm" variant="ghost" asChild>
                <Link href="/" target="_blank">
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">View Blog</span>
                </Link>
              </Button>

              <ColorSchemeToggle />

              <Button
                size="sm"
                variant="ghost"
                onClick={logout}
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          }
        />
      }
    >
      {children}
    </AppShell>
  );
}
