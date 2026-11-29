import { notFound } from "next/navigation";
import { StoreShell } from "@/components/storefront/store-shell";
import { getStorefrontBySlug } from "@/lib/server-api";

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ storeSlug: string }>;
}) {
  const { storeSlug } = await params;
  const payload = await getStorefrontBySlug(storeSlug);
  if (!payload) notFound();

  return <StoreShell store={payload.store}>{children}</StoreShell>;
}
