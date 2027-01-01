"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { PageHeader, Switch } from "@niwa/ui/components";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  BankAccount,
  StoreDto,
  StoreLayoutSection,
  StoreLink,
  StoreLinkPlatform,
  StoreThemePreset,
} from "@niwa/toko-validators";
import {
  apiClient,
  formatApiErrorMessage,
  uploadStoreAsset,
} from "@/lib/api";
import { STORE_LINK_PLATFORMS, STORE_THEME_PRESETS } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

const SECTION_LABELS: Record<StoreLayoutSection["id"], string> = {
  hero_banner: "Hero Banner & Store Intro",
  active_promos: "Active Vouchers & Promos",
  preorder_batches: "Open Pre-order Batches",
  ready_stock_catalog: "Ready Stock Catalog",
  store_info: "Store Info & Payment Details",
};

export default function AdminSettingsPage() {
  const { activeStore, refreshProfile } = useAuth();
  if (!activeStore) return null;
  return (
    <AdminSettingsForm
      key={activeStore.id}
      activeStore={activeStore}
      refreshProfile={refreshProfile}
    />
  );
}

function AdminSettingsForm({
  activeStore,
  refreshProfile,
}: {
  activeStore: StoreDto;
  refreshProfile: () => Promise<unknown>;
}) {
  const { toast } = useToast();

  const [name, setName] = React.useState(activeStore.name);
  const [bio, setBio] = React.useState(activeStore.bio);
  const [whatsapp, setWhatsapp] = React.useState(activeStore.whatsapp_number);
  const [bannerUrl, setBannerUrl] = React.useState<string | null>(
    activeStore.banner_url
  );
  const [logoUrl, setLogoUrl] = React.useState<string | null>(
    activeStore.logo_url
  );
  const [qrisUrl, setQrisUrl] = React.useState<string | null>(
    activeStore.payment_instructions.qris_url ?? null
  );
  const [paymentNotes, setPaymentNotes] = React.useState(
    activeStore.payment_instructions.notes ?? ""
  );
  const [bankAccounts, setBankAccounts] = React.useState<BankAccount[]>(
    activeStore.payment_instructions.bank_accounts
  );
  const [socialLinks, setSocialLinks] = React.useState<StoreLink[]>(
    activeStore.social_links ?? []
  );
  const [preset, setPreset] = React.useState<StoreThemePreset>(
    activeStore.theme_config.preset
  );
  const [radius, setRadius] = React.useState<"sm" | "md" | "lg">(
    activeStore.theme_config.radius
  );
  const [layout, setLayout] = React.useState<StoreLayoutSection[]>(
    activeStore.layout_config
  );
  const [uploading, setUploading] = React.useState<string | null>(null);

  const saveMutation = useMutation({
    mutationFn: () => {
      const themeMeta = STORE_THEME_PRESETS[preset];
      return apiClient.patch<{ store: StoreDto }>(
        `/api/v1/admin/stores/${activeStore!.id}`,
        {
          name,
          bio,
          whatsapp_number: whatsapp,
          banner_url: bannerUrl,
          logo_url: logoUrl,
          payment_instructions: {
            bank_accounts: bankAccounts.filter(
              (b) => b.bank_name && b.account_number
            ),
            qris_url: qrisUrl,
            notes: paymentNotes || null,
          },
          social_links: socialLinks
            .filter((l) => l.url.trim().length > 0)
            .map((l) => ({
              platform: l.platform,
              url: l.url.trim(),
              ...(l.label?.trim() ? { label: l.label.trim() } : {}),
            })),
          theme_config: {
            preset,
            primary_color: themeMeta.primaryLight,
            accent_color: themeMeta.swatch,
            radius,
          },
          layout_config: layout.map((sec, idx) => ({ ...sec, order: idx + 1 })),
        }
      );
    },
    onSuccess: async () => {
      await refreshProfile();
      toast({
        title: "Store settings saved",
        description: "Your microsite changes are live immediately.",
      });
    },
    onError: (err) =>
      toast({
        title: "Failed to save settings",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const handleUpload = async (
    folder: "banners" | "logos" | "qris",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeStore) return;
    setUploading(folder);
    try {
      const { url, compression } = await uploadStoreAsset(
        activeStore.id,
        file,
        folder
      );
      if (folder === "banners") setBannerUrl(url);
      if (folder === "logos") setLogoUrl(url);
      if (folder === "qris") setQrisUrl(url);
      toast({
        title: "Image uploaded",
        ...(compression ? { description: compression.summary } : {}),
      });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setUploading(null);
    }
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= layout.length) return;
    const copy = [...layout];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved!);
    setLayout(copy.map((s, i) => ({ ...s, order: i + 1 })));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Storefront Settings"
        description="Customize your profile, R2 banner/QRIS assets, bank accounts, theme preset, and microsite section order."
        actions={
          <Button
            size="sm"
            onClick={() => saveMutation.mutate()}
            disabled={saveMutation.isPending}
          >
            {saveMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="font-serif text-lg font-medium">
              Store Profile & Branding
            </CardTitle>
            <CardDescription>
              Displayed in your microsite header and Open Graph social previews
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Store Name</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>WhatsApp Number</Label>
              <Input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Bio</Label>
              <Textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3.5 py-2 text-xs font-medium hover:bg-surface-muted">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading === "banners"
                  ? "Uploading Banner..."
                  : bannerUrl
                    ? "Replace Hero Banner"
                    : "Upload Hero Banner"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUpload("banners", e)}
                />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3.5 py-2 text-xs font-medium hover:bg-surface-muted">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading === "logos"
                  ? "Uploading Logo..."
                  : logoUrl
                    ? "Replace Logo"
                    : "Upload Logo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleUpload("logos", e)}
                />
              </label>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle className="font-serif text-lg font-medium">
              Theme Tokens & Section Layout
            </CardTitle>
            <CardDescription>
              Toggle and reorder the 5 fixed mobile-first microsite blocks
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Accent Palette</Label>
                <Select
                  value={preset}
                  onValueChange={(v) => setPreset(v as StoreThemePreset)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STORE_THEME_PRESETS).map(([key, meta]) => (
                      <SelectItem key={key} value={key}>
                        {meta.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Card Radius</Label>
                <Select
                  value={radius}
                  onValueChange={(v) => setRadius(v as "sm" | "md" | "lg")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sm">Crisp (sm)</SelectItem>
                    <SelectItem value="md">Balanced (md)</SelectItem>
                    <SelectItem value="lg">Soft (lg)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Microsite Sections</Label>
              {layout.map((sec, idx) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] border border-border bg-surface-muted px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Switch
                      checked={sec.enabled}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setLayout((prev) =>
                          prev.map((item) =>
                            item.id === sec.id
                              ? { ...item, enabled: checked }
                              : item
                          )
                        );
                      }}
                    />
                    <span className="font-medium">
                      {SECTION_LABELS[sec.id]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={idx === layout.length - 1}
                      onClick={() => moveSection(idx, 1)}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)] lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="font-serif text-lg font-medium">
                  Manual Payment Instructions (Bank Transfer & QRIS)
                </CardTitle>
                <CardDescription>
                  Shown to guest buyers on their order tracking page
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setBankAccounts((prev) => [
                    ...prev,
                    { bank_name: "", account_number: "", account_holder: "" },
                  ])
                }
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Bank
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {bankAccounts.map((acc, idx) => (
              <div
                key={idx}
                className="grid gap-2 sm:grid-cols-[1fr_1.2fr_1.2fr_auto] items-end"
              >
                <div className="space-y-1">
                  <Label className="text-xs">Bank</Label>
                  <Input
                    placeholder="BCA"
                    value={acc.bank_name}
                    onChange={(e) =>
                      setBankAccounts((prev) =>
                        prev.map((a, i) =>
                          i === idx ? { ...a, bank_name: e.target.value } : a
                        )
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Account Number</Label>
                  <Input
                    placeholder="5270819204"
                    value={acc.account_number}
                    onChange={(e) =>
                      setBankAccounts((prev) =>
                        prev.map((a, i) =>
                          i === idx
                            ? { ...a, account_number: e.target.value }
                            : a
                        )
                      )
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Account Holder</Label>
                  <Input
                    placeholder="Store Owner Name"
                    value={acc.account_holder}
                    onChange={(e) =>
                      setBankAccounts((prev) =>
                        prev.map((a, i) =>
                          i === idx
                            ? { ...a, account_holder: e.target.value }
                            : a
                        )
                      )
                    }
                  />
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setBankAccounts((prev) => prev.filter((_, i) => i !== idx))
                  }
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))}

            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="space-y-1.5">
                <Label>Payment Notes</Label>
                <Textarea
                  rows={2}
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Include your Order Number in the transfer note..."
                />
              </div>
              <div className="space-y-1.5">
                <Label>QRIS Image (optional)</Label>
                <div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3.5 py-2 text-xs font-medium hover:bg-surface-muted">
                    <ImagePlus className="h-3.5 w-3.5" />
                    {uploading === "qris"
                      ? "Uploading QRIS..."
                      : qrisUrl
                        ? "Replace QRIS Image"
                        : "Upload QRIS Image"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleUpload("qris", e)}
                    />
                  </label>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)] lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="font-serif text-lg font-medium">
                  Social Media & Marketplace Links
                </CardTitle>
                <CardDescription>
                  Connect Instagram, X, Threads, Bluesky, Shopee, Tokopedia,
                  Blibli, and other channels on your storefront
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setSocialLinks((prev) => [
                    ...prev,
                    { platform: "instagram", url: "", label: "" },
                  ])
                }
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" />
                Add Link
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {socialLinks.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No social or marketplace links added yet. Click &ldquo;Add
                Link&rdquo; to attach your Instagram, Bluesky, Shopee,
                Tokopedia, or Blibli pages.
              </p>
            ) : (
              socialLinks.map((link, idx) => {
                const platformMeta = STORE_LINK_PLATFORMS[link.platform];
                return (
                  <div
                    key={idx}
                    className="grid gap-2 sm:grid-cols-[180px_1fr_160px_auto] items-end"
                  >
                    <div className="space-y-1">
                      <Label className="text-xs">Platform</Label>
                      <Select
                        value={link.platform}
                        onValueChange={(val) =>
                          setSocialLinks((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, platform: val as StoreLinkPlatform }
                                : item
                            )
                          )
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Object.entries(STORE_LINK_PLATFORMS).map(
                            ([key, meta]) => (
                              <SelectItem key={key} value={key}>
                                {meta.label}
                              </SelectItem>
                            )
                          )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">URL</Label>
                      <Input
                        type="url"
                        placeholder={platformMeta.placeholder}
                        value={link.url}
                        onChange={(e) =>
                          setSocialLinks((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, url: e.target.value } : item
                            )
                          )
                        }
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Custom Label (optional)</Label>
                      <Input
                        placeholder={platformMeta.label}
                        value={link.label ?? ""}
                        onChange={(e) =>
                          setSocialLinks((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, label: e.target.value }
                                : item
                            )
                          )
                        }
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        setSocialLinks((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
