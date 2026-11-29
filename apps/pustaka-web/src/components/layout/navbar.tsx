"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  LayoutDashboard,
  Library,
  LogIn,
  Shield,
  User as UserIcon,
} from "lucide-react";
import {
  BottomNav,
  BottomNavItem,
  BottomNavItemContent,
  bottomNavItemClasses,
} from "@niwa/ui/components";
import {
  Button,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@niwa/ui/primitives";
import {
  AppHeader,
  BrandLockup,
  PillNav,
  PillNavItem,
  UserMenu,
} from "@niwa/ui/templates";
import { useAuth } from "@/providers/auth-provider";

export function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, isLoading, loginWithSso, logout } =
    useAuth();

  const navItems = React.useMemo(() => {
    const items = [
      {
        href: "/",
        label: isAuthenticated ? "Dashboard" : "Home",
        mobileLabel: "Home",
        icon: LayoutDashboard,
        active: pathname === "/",
      },
      {
        href: "/libraries",
        label: "Libraries",
        mobileLabel: "Libraries",
        icon: Library,
        active:
          pathname === "/libraries" || pathname.startsWith("/libraries/"),
      },
      {
        href: "/books",
        label: "Catalog",
        mobileLabel: "Catalog",
        icon: BookOpen,
        active: pathname === "/books" || pathname.startsWith("/books/"),
      },
    ];

    if (isAuthenticated) {
      items.push({
        href: "/profile",
        label: "Profile",
        mobileLabel: "Profile",
        icon: UserIcon,
        active: pathname === "/profile",
      });
    }

    if (isAdmin) {
      items.push({
        href: "/admin",
        label: "Admin",
        mobileLabel: "Admin",
        icon: Shield,
        active: pathname.startsWith("/admin"),
      });
    }

    return items;
  }, [isAuthenticated, isAdmin, pathname]);

  const handleSignIn = () => {
    loginWithSso(
      typeof window !== "undefined" ? window.location.href : undefined
    );
  };

  return (
    <>
      <AppHeader
        maxWidth="6xl"
        brand={
          <Link href="/" className="group">
            <BrandLockup
              icon={<Library className="h-5 w-5" />}
              title="Pustaka"
              subtitle="Personal & Shared Libraries"
            />
          </Link>
        }
        nav={
          <PillNav label="Primary" className="hidden md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <PillNavItem key={item.href} active={item.active} asChild>
                  <Link href={item.href}>
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                </PillNavItem>
              );
            })}
          </PillNav>
        }
        actions={
          isAuthenticated && user ? (
            <UserMenu
              name={user.username}
              email={user.email}
              badge={isAdmin ? "Admin" : undefined}
              onSignOut={logout}
            >
              <DropdownMenuItem asChild>
                <Link href="/" className="w-full cursor-pointer">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/libraries" className="w-full cursor-pointer">
                  <Library className="h-4 w-4" />
                  Libraries
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/books" className="w-full cursor-pointer">
                  <BookOpen className="h-4 w-4" />
                  Book Catalog
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/profile" className="w-full cursor-pointer">
                  <UserIcon className="h-4 w-4" />
                  My Profile
                </Link>
              </DropdownMenuItem>
              {isAdmin && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/admin" className="w-full cursor-pointer">
                      <Shield className="h-4 w-4" />
                      Admin Console
                    </Link>
                  </DropdownMenuItem>
                </>
              )}
            </UserMenu>
          ) : !isLoading ? (
            <Button size="sm" onClick={handleSignIn}>
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </Button>
          ) : null
        }
      />

      <BottomNav label="Pustaka mobile navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={bottomNavItemClasses(item.active)}
            >
              <BottomNavItemContent
                icon={<Icon className="h-5 w-5" />}
                label={item.mobileLabel}
                active={item.active}
              />
            </Link>
          );
        })}
        {!isAuthenticated && !isLoading && (
          <BottomNavItem
            icon={<LogIn className="h-5 w-5" />}
            label="Sign In"
            onClick={handleSignIn}
          />
        )}
      </BottomNav>
    </>
  );
}
