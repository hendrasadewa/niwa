import type { ReactNode } from "react";
import { AuthCardLayout as NiwaAuthCardLayout } from "@niwa/ui/templates";

export function AuthCardLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <NiwaAuthCardLayout
      brandIcon="N"
      kicker="NIWA / IDENTITY"
      title={title}
      subtitle={subtitle}
      footer={footer}
    >
      {children}
    </NiwaAuthCardLayout>
  );
}
