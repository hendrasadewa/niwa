"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, Plus } from "lucide-react";
import {
  EmptyState,
  PageHeader,
  Progress,
  Skeleton,
  Switch,
} from "@niwa/ui/components";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@niwa/ui/primitives";
import { useToast } from "@niwa/ui/hooks";
import type {
  PreorderBatchDto,
  PreorderBatchStatus,
  ProductDto,
} from "@niwa/toko-validators";
import { apiClient, formatApiErrorMessage } from "@/lib/api";
import { formatDateShort } from "@/lib/format";
import { useAuth } from "@/providers/auth-provider";

export default function AdminPreordersPage() {
  const { activeStore } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [openDialog, setOpenDialog] = React.useState(false);
  const [productId, setProductId] = React.useState("");
  const [batchName, setBatchName] = React.useState("");
  const [maxQuota, setMaxQuota] = React.useState("30");
  const [openAt, setOpenAt] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [closeAt, setCloseAt] = React.useState(() =>
    new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10)
  );
  const [estimatedShipDate, setEstimatedShipDate] = React.useState(() =>
    new Date(Date.now() + 21 * 86400_000).toISOString().slice(0, 10)
  );
  const [allowDp, setAllowDp] = React.useState(true);
  const [dpPercentage, setDpPercentage] = React.useState("50");

  const { data: batchesData, isLoading } = useQuery({
    queryKey: ["toko", "admin-preorders", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ batches: PreorderBatchDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/preorders`
      ),
  });

  const { data: productsData } = useQuery({
    queryKey: ["toko", "admin-products", activeStore?.id],
    enabled: Boolean(activeStore?.id),
    queryFn: () =>
      apiClient.get<{ products: ProductDto[] }>(
        `/api/v1/admin/stores/${activeStore!.id}/products`
      ),
  });

  const preorderProducts = (productsData?.products ?? []).filter(
    (p) => p.type === "preorder"
  );

  const createMutation = useMutation({
    mutationFn: () =>
      apiClient.post(`/api/v1/admin/stores/${activeStore!.id}/preorders`, {
        product_id: productId,
        batch_name: batchName,
        open_at: new Date(openAt).toISOString(),
        close_at: new Date(closeAt).toISOString(),
        max_quota: maxQuota.trim() === "" ? null : Number(maxQuota) || 10,
        estimated_ship_date: estimatedShipDate,
        allow_dp: allowDp,
        dp_percentage: allowDp ? Number(dpPercentage) || 50 : null,
        status: "open",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-preorders", activeStore?.id],
      });
      setOpenDialog(false);
      setBatchName("");
      toast({ title: "Pre-order batch created" });
    },
    onError: (err) =>
      toast({
        title: "Could not create batch",
        description: formatApiErrorMessage(err),
        variant: "destructive",
      }),
  });

  const statusMutation = useMutation({
    mutationFn: (vars: { batchId: string; status: PreorderBatchStatus }) =>
      apiClient.patch(
        `/api/v1/admin/stores/${activeStore!.id}/preorders/${vars.batchId}`,
        { status: vars.status }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["toko", "admin-preorders", activeStore?.id],
      });
      toast({ title: "Batch status updated" });
    },
  });

  const batches = batchesData?.batches ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pre-order Batches"
        description="Run time-bound and quota-bound pre-order batches with optional Down Payment (DP) + Settlement."
        actions={
          <Button size="sm" onClick={() => setOpenDialog(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Batch
          </Button>
        }
      />

      {isLoading ? (
        <Skeleton className="h-56 rounded-[var(--radius-xl)]" />
      ) : batches.length === 0 ? (
        <div className="space-y-3 text-center">
          <EmptyState
            title="No pre-order batches yet"
            description="Create a pre-order product first, then schedule a quota-bound batch here."
          />
          <Button size="sm" onClick={() => setOpenDialog(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            New Batch
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {batches.map((b) => {
            const pct =
              b.max_quota !== null && b.max_quota > 0
                ? Math.min(100, Math.round((b.reserved_qty / b.max_quota) * 100))
                : 0;
            return (
              <Card
                key={b.id}
                className="rounded-[var(--radius-xl)] border-border bg-surface shadow-[var(--shadow-card)]"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="font-serif text-lg font-medium">
                        {b.batch_name}
                      </CardTitle>
                      <CardDescription>
                        {b.product_name ?? b.product_id}
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {b.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Reserved Quota
                      </span>
                      <span className="font-medium">
                        {b.max_quota === null
                          ? `${b.reserved_qty} reserved (Unlimited)`
                          : `${b.reserved_qty} / ${b.max_quota} slots (${b.remaining_quota} left)`}
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <CalendarClock className="h-3.5 w-3.5" />
                      Closes {formatDateShort(b.close_at)}
                    </div>
                    <div>Est. Ship: {b.estimated_ship_date}</div>
                    <div className="col-span-2">
                      Payment:{" "}
                      {b.allow_dp
                        ? `100% Upfront or ${b.dp_percentage ?? 50}% DP + Settlement`
                        : "100% Upfront only"}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Select
                      value={b.status}
                      onValueChange={(val) =>
                        statusMutation.mutate({
                          batchId: b.id,
                          status: val as PreorderBatchStatus,
                        })
                      }
                    >
                      <SelectTrigger className="h-8 w-[160px] text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif">
              Create Pre-order Batch
            </DialogTitle>
            <DialogDescription>
              Schedule a quota-bound batch for one of your pre-order products.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Pre-order Product</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a pre-order product" />
                </SelectTrigger>
                <SelectContent>
                  {preorderProducts.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Batch Name</Label>
              <Input
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g. Batch 2 — January Roast"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Max Quota (slots)</Label>
                <Input
                  type="number"
                  min={1}
                  value={maxQuota}
                  onChange={(e) => setMaxQuota(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Estimated Ship Date</Label>
                <Input
                  type="date"
                  value={estimatedShipDate}
                  onChange={(e) => setEstimatedShipDate(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Open Date</Label>
                <Input
                  type="date"
                  value={openAt}
                  onChange={(e) => setOpenAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Close Date</Label>
                <Input
                  type="date"
                  value={closeAt}
                  onChange={(e) => setCloseAt(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-border bg-surface-muted p-3">
              <div>
                <div className="text-sm font-medium">Allow Down Payment (DP)</div>
                <div className="text-xs text-muted-foreground">
                  Let buyers lock a slot with partial DP and pay settlement later
                </div>
              </div>
              <Switch checked={allowDp} onChange={(e) => setAllowDp(e.target.checked)} />
            </div>
            {allowDp && (
              <div className="space-y-1.5">
                <Label>DP Percentage (%)</Label>
                <Input
                  type="number"
                  min={10}
                  max={90}
                  value={dpPercentage}
                  onChange={(e) => setDpPercentage(e.target.value)}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !productId || !batchName}
            >
              {createMutation.isPending ? "Creating..." : "Create Batch"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
