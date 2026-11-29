"use client";

import type { ReactNode } from "react";
import { LogOut } from "lucide-react";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../primitives";

export interface UserMenuProps {
  name: string;
  email?: string;
  badge?: ReactNode;
  children?: ReactNode;
  onSignOut?: () => void;
  signOutLabel?: string;
}

export function UserMenu({
  name,
  email,
  badge,
  children,
  onSignOut,
  signOutLabel = "Sign Out",
}: UserMenuProps) {
  const initial = name.trim().slice(0, 1).toUpperCase() || "?";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 rounded-full pl-2 pr-2.5 font-medium sm:pl-2.5 sm:pr-3"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {initial}
          </span>
          <span className="hidden max-w-[120px] truncate text-xs sm:inline">
            {name}
          </span>
          {badge && (
            <Badge
              variant="secondary"
              className="hidden h-5 px-1.5 text-[10px] sm:inline-flex"
            >
              {badge}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{name}</p>
            {email && (
              <p className="truncate text-xs leading-none text-muted-foreground">
                {email}
              </p>
            )}
          </div>
        </DropdownMenuLabel>
        {children && (
          <>
            <DropdownMenuSeparator />
            {children}
          </>
        )}
        {onSignOut && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onSignOut}
              className="cursor-pointer text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              {signOutLabel}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
