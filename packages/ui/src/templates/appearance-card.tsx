"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { Card } from "../components/card";
import { ColorSchemeToggle } from "../components/color-scheme-toggle";

export interface AppearanceCardProps
  extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  title?: ReactNode;
  description?: ReactNode;
  label?: ReactNode;
  helperText?: ReactNode;
}

export function AppearanceCard({
  title = "Appearance",
  description = "Choose how this app looks across your browser. Your preference is saved locally.",
  label = "Color scheme",
  helperText = "Light, dark, or match your system preference.",
  className,
  ...props
}: AppearanceCardProps) {
  return (
    <Card title={title} description={description} className={className} {...props}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-medium text-foreground">{label}</p>
          {helperText && (
            <p className="mt-0.5 text-xs text-muted-foreground">{helperText}</p>
          )}
        </div>
        <ColorSchemeToggle />
      </div>
    </Card>
  );
}
