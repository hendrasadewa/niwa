"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, LogIn } from "lucide-react";
import { useToast } from "@niwa/ui/hooks";
import { Button } from "@niwa/ui/primitives";
import { AuthGateCard } from "@niwa/ui/templates";
import { useAuth } from "@/providers/auth-provider";

export interface AuthGuardProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export function AuthGuard({ children, requireAdmin = false }: AuthGuardProps) {
  const { isAuthenticated, isAdmin, isLoading, loginWithSso } = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  React.useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    if (requireAdmin && !isAdmin) {
      toast({
        variant: "destructive",
        title: "Access denied",
        description: "Administrator privileges are required to view that page.",
      });
      router.replace("/");
    }
  }, [isAdmin, isAuthenticated, isLoading, requireAdmin, router, toast]);

  if (isLoading || !isAuthenticated) {
    return (
      <AuthGateCard
        loading={isLoading}
        loadingLabel="Verifying session..."
        icon={<Lock className="h-5 w-5" />}
        title="Sign in required"
        description={
          requireAdmin
            ? "Sign in with an administrator Niwa account to access the Admin Console."
            : "Sign in with your Niwa account to view your profile and personal reading settings."
        }
        actions={
          <>
            <Button
              onClick={() =>
                loginWithSso(
                  typeof window !== "undefined"
                    ? window.location.href
                    : undefined
                )
              }
            >
              <LogIn className="h-4 w-4" />
              Sign in with Niwa
            </Button>
            <Button variant="outline" asChild>
              <Link href="/books">Browse Catalog</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (requireAdmin && !isAdmin) {
    return null;
  }

  return <>{children}</>;
}

export function withAuth<P extends object>(
  Component: React.ComponentType<P>,
  options?: { requireAdmin?: boolean }
) {
  const WrappedComponent = (props: P) => (
    <AuthGuard requireAdmin={options?.requireAdmin}>
      <Component {...props} />
    </AuthGuard>
  );

  WrappedComponent.displayName = `withAuth(${
    Component.displayName || Component.name || "Component"
  })`;

  return WrappedComponent;
}
