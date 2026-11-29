"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lock, Pencil, Plus, Trash2, Check, X } from "lucide-react";
import { Skeleton } from "@niwa/ui/components";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type { CatalogProductTypeDto } from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";

export function ProductTypesDialog({
  open,
  onOpenChange,
  storeId,
  isStoreOwner,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  isStoreOwner: boolean;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editDescription, setEditDescription] = React.useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["toko", "product-types", storeId],
    enabled: Boolean(storeId && open),
    queryFn: () =>
      apiClient.get<{ product_types: CatalogProductTypeDto[] }>(
        `/api/v1/admin/stores/${storeId}/product-types`
      ),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient.post(`/api/v1/admin/stores/${storeId}/product-types`, {
        name,
        description,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "product-types", storeId],
      });
      setName("");
      setDescription("");
      toast({ title: "Product type added" });
    },
    onError: (err) =>
      toast({
        title: "Could not add product type",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const updateMutation = useMutation({
    mutationFn: (typeId: string) =>
      apiClient.patch(
        `/api/v1/admin/stores/${storeId}/product-types/${typeId}`,
        {
          name: editName,
          description: editDescription,
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "product-types", storeId],
      });
      setEditingId(null);
      toast({ title: "Product type updated" });
    },
    onError: (err) =>
      toast({
        title: "Could not update product type",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (typeId: string) =>
      apiClient.delete(
        `/api/v1/admin/stores/${storeId}/product-types/${typeId}`
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "product-types", storeId],
      });
      toast({ title: "Custom product type deleted" });
    },
    onError: (err) =>
      toast({
        title: "Could not delete product type",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const allTypes = data?.product_types ?? [];
  const customTypes = allTypes.filter((t) => !t.is_system);
  const systemTypes = allTypes.filter((t) => t.is_system);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif">Product Types</DialogTitle>
          <DialogDescription>
            Categorize products using Toko&apos;s default ecommerce types or
            create custom types for your store. Only the store owner can add,
            edit, or remove custom types.
          </DialogDescription>
        </DialogHeader>

        {isStoreOwner ? (
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface-muted/60 p-3.5 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Add Custom Product Type (Owner Only)
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label className="text-xs">Type Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Limited Merch, Seasonal Hamper"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Description (optional)</Label>
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short note for your catalog"
                />
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || name.trim().length < 2}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              {createMutation.isPending ? "Adding..." : "Add Custom Type"}
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface-muted/60 px-3 py-2 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>
              Viewing in read-only mode. Only the store owner can add or edit
              custom product types.
            </span>
          </div>
        )}

        {isLoading ? (
          <Skeleton className="h-40 rounded-[var(--radius-lg)]" />
        ) : (
          <div className="space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Your Custom Types ({customTypes.length})
              </div>
              {customTypes.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No custom product types yet.
                </p>
              ) : (
                <div className="divide-y divide-border rounded-[var(--radius-lg)] border border-border">
                  {customTypes.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3"
                    >
                      {editingId === t.id ? (
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <Input
                            className="h-8 max-w-[180px]"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                          />
                          <Input
                            className="h-8 flex-1 min-w-[160px]"
                            value={editDescription}
                            onChange={(e) => setEditDescription(e.target.value)}
                            placeholder="Description"
                          />
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => updateMutation.mutate(t.id)}
                            disabled={updateMutation.isPending}
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingId(null)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="text-sm font-medium">{t.name}</div>
                            {t.description && (
                              <div className="text-xs text-muted-foreground">
                                {t.description}
                              </div>
                            )}
                          </div>
                          {isStoreOwner && (
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingId(t.id);
                                  setEditName(t.name);
                                  setEditDescription(t.description);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteMutation.mutate(t.id)}
                                disabled={deleteMutation.isPending}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                              </Button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Default Ecommerce Types ({systemTypes.length})
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {systemTypes.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-[var(--radius-md)] border border-border/80 bg-surface p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">{t.name}</span>
                      <Badge variant="outline" className="text-[10px]">
                        Default
                      </Badge>
                    </div>
                    {t.description && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
