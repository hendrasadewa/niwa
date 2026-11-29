import { useState } from "react";
import { NavLink, Navigate, Outlet, useNavigate } from "react-router";
import { Badge, Button, FullPageLoader } from "@niwa/ui/components";
import {
  AuthGateCard,
  BrandLockup,
  SidebarNav,
  SidebarNavGroup,
  SidebarShell,
  sidebarNavItemClasses,
} from "@niwa/ui/templates";
import { useAuth } from "../context/auth-context";
import { maskEmail } from "../lib/format";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const ACCOUNT_NAV: NavItem[] = [
  { to: "/account", label: "Profile & Security", end: true },
  { to: "/account/sessions", label: "Active Sessions" },
  { to: "/account/apps", label: "Connected Apps" },
];

const ADMIN_NAV: NavItem[] = [
  { to: "/admin/apps", label: "Apps Registry" },
  { to: "/admin/roles", label: "Roles & Permissions" },
  { to: "/admin/users", label: "Users Directory" },
];

export function RequireAuth() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <FullPageLoader label="Checking session..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <PortalLayout />;
}

export function RequireAdmin() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  if (!isAdmin) {
    return (
      <AuthGateCard
        icon={<span className="font-serif text-base font-semibold">!</span>}
        title="Administrator Access Required"
        description="Administrator privileges are required to access the ACL dashboard."
        actions={
          <Button
            variant="secondary"
            size="md"
            onClick={() => navigate("/account")}
          >
            Back to Account
          </Button>
        }
      />
    );
  }

  return <Outlet />;
}

function NavSection({ title, items }: { title: string; items: NavItem[] }) {
  return (
    <SidebarNavGroup label={title}>
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => sidebarNavItemClasses(isActive)}
        >
          {item.label}
        </NavLink>
      ))}
    </SidebarNavGroup>
  );
}

function PortalLayout() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate("/login", { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SidebarShell
      mobileMode="drawer"
      maxWidth="6xl"
      brand={
        <BrandLockup
          icon={<span className="font-serif text-base font-semibold">N</span>}
          title="Niwa Account"
          subtitle="Identity & Access"
        />
      }
      sidebar={
        <SidebarNav>
          <NavSection title="Account" items={ACCOUNT_NAV} />
          {isAdmin && <NavSection title="Admin ACL" items={ADMIN_NAV} />}
        </SidebarNav>
      }
      sidebarFooter={
        <div className="space-y-3">
          <div className="space-y-1 px-2">
            <div className="flex items-center gap-2">
              <p className="truncate text-xs font-semibold text-foreground">
                {user?.name}
              </p>
              {isAdmin && <Badge variant="primary">Admin</Badge>}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              {maskEmail(user?.email)}
            </p>
          </div>
          <Button
            variant="secondary"
            size="md"
            className="w-full"
            disabled={signingOut}
            onClick={handleSignOut}
          >
            {signingOut ? "Signing out..." : "Sign Out"}
          </Button>
        </div>
      }
    >
      <Outlet />
    </SidebarShell>
  );
}
