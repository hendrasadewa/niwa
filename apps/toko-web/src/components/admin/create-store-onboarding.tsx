"use client";

import * as React from "react";
import { Store } from "lucide-react";
import {
  Button,
  Input,
  Label,
  Textarea,
} from "@niwa/ui/primitives";
import { OnboardingCard } from "@niwa/ui/templates";
import { useToast } from "@niwa/ui/hooks";
import type { StoreDto } from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

export function CreateStoreOnboarding() {
  const { refreshProfile, setActiveStoreId } = useAuth();
  const { toast } = useToast();
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [whatsapp, setWhatsapp] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiClient.post<{ store: StoreDto }>(
        "/api/v1/admin/stores",
        {
          name,
          slug: slug.toLowerCase().trim(),
          whatsapp_number: whatsapp,
          bio,
        }
      );
      await refreshProfile();
      setActiveStoreId(res.store.id);
      toast({
        title: "Store created",
        description: `Your storefront is live at /store/${res.store.slug}`,
      });
    } catch (err) {
      toast({
        title: "Could not create store",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <OnboardingCard
      maxWidth="xl"
      icon={<Store className="h-5 w-5" />}
      title="Create your first Toko storefront"
      description="Launch a mobile-first microsite with ready-stock catalog, pre-order batches, and manual payment tracking in under a minute."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="store-name">Store Name</Label>
              <Input
                id="store-name"
                required
                placeholder="e.g. Kopi Senja Roastery"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="store-slug">Store URL Slug</Label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">/store/</span>
                <Input
                  id="store-slug"
                  required
                  placeholder="kopi-senja"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="store-wa">WhatsApp Number</Label>
              <Input
                id="store-wa"
                required
                placeholder="6281234567890"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="store-bio">Short Bio</Label>
              <Textarea
                id="store-bio"
                rows={3}
                placeholder="Tell buyers what you make and how often you ship..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating store..." : "Launch Storefront"}
            </Button>
      </form>
    </OnboardingCard>
  );
}
