import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useParams } from "@tanstack/react-router";
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Pencil,
  ShoppingCart,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  OrderItemPublic,
  OrderPublic,
  ProductPublic,
} from "../../backend";
import { OrderItemStatus } from "../../backend";
import {
  useDeleteOrderItem,
  useMyOrderItems,
  useOrderSummaries,
  useUpdateOrderItem,
} from "../../hooks/useOrderItems";
import { useOrder } from "../../hooks/useOrders";
import { useProductsList } from "../../hooks/useProducts";
import {
  computeLineTotal,
  formatCurrency,
  getQuantityHelperText,
  getQuantityStep,
  unitMeasureLabel,
} from "../../lib/utils";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatQty(quantity: number, product: ProductPublic): string {
  const measure = unitMeasureLabel(product.unit_measure);
  if (product.unit_splittable) {
    // quantity IS the native measure amount (kg/L)
    return `${quantity} ${measure}`;
  }
  return `${Math.round(quantity)} × ${measure}`;
}

// ─── Inline edit row ──────────────────────────────────────────────────────────

function EditRow({
  item,
  product,
  orderId,
  onCancel,
}: {
  item: OrderItemPublic;
  product: ProductPublic;
  orderId: bigint;
  onCancel: () => void;
}) {
  const [qty, setQty] = useState(item.quantity.toString());
  const update = useUpdateOrderItem();

  const step = getQuantityStep(product);
  const min = step;
  const max = product.unit_splittable ? product.unit_volume_weight : undefined;

  function handleSave() {
    const parsed = Number.parseFloat(qty);
    if (Number.isNaN(parsed) || parsed <= 0) {
      toast.error("Enter a valid quantity");
      return;
    }
    if (!product.unit_splittable && parsed % 1 !== 0) {
      toast.error("This product requires whole units only");
      return;
    }
    if (product.unit_splittable && parsed > product.unit_volume_weight) {
      const measure = unitMeasureLabel(product.unit_measure);
      toast.error(`Maximum is ${product.unit_volume_weight} ${measure}`);
      return;
    }
    update.mutate(
      { id: item.id, quantity: parsed, orderId },
      {
        onSuccess: () => {
          toast.success("Quantity updated");
          onCancel();
        },
        onError: (e) =>
          toast.error(e instanceof Error ? e.message : "Update failed"),
      },
    );
  }

  return (
    <td colSpan={5} className="px-3 py-2">
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
          step={step}
          min={min}
          max={max}
          className="form-input w-28 h-8 text-sm"
          data-ocid={`edit-qty-input-${item.id}`}
          aria-label="Quantity"
        />
        <span className="text-sm text-muted-foreground">
          {unitMeasureLabel(product.unit_measure)}
        </span>
        <Button
          size="sm"
          onClick={handleSave}
          disabled={update.isPending}
          data-ocid={`edit-save-${item.id}`}
        >
          Save
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={onCancel}
          data-ocid={`edit-cancel-${item.id}`}
        >
          <X size={14} />
        </Button>
      </div>
    </td>
  );
}

// ─── Delete confirmation ──────────────────────────────────────────────────────

function DeleteConfirmRow({
  item,
  orderId,
  onCancel,
}: {
  item: OrderItemPublic;
  orderId: bigint;
  onCancel: () => void;
}) {
  const del = useDeleteOrderItem();

  function handleDelete() {
    del.mutate(
      { id: item.id, orderId },
      {
        onSuccess: () => toast.success("Item removed"),
        onError: (e) =>
          toast.error(e instanceof Error ? e.message : "Remove failed"),
      },
    );
    onCancel();
  }

  return (
    <td colSpan={5} className="px-3 py-2">
      <div className="flex items-center gap-3">
        <span className="text-sm text-destructive font-medium">
          Remove this item?
        </span>
        <Button
          size="sm"
          variant="destructive"
          onClick={handleDelete}
          disabled={del.isPending}
          data-ocid={`delete-confirm-${item.id}`}
        >
          Remove
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={onCancel}
          data-ocid={`delete-cancel-${item.id}`}
        >
          Cancel
        </Button>
      </div>
    </td>
  );
}

// ─── Active item row ──────────────────────────────────────────────────────────

function ActiveItemRow({
  item,
  product,
  orderId,
  isOpen,
}: {
  item: OrderItemPublic;
  product: ProductPublic | undefined;
  orderId: bigint;
  isOpen: boolean;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");

  if (!product) return null;

  const lineTotal = computeLineTotal(item.quantity, product);

  if (mode === "edit") {
    return (
      <tr className="border-b border-border bg-accent/5">
        <EditRow
          item={item}
          product={product}
          orderId={orderId}
          onCancel={() => setMode("view")}
        />
      </tr>
    );
  }

  if (mode === "delete") {
    return (
      <tr className="border-b border-border bg-destructive/5">
        <DeleteConfirmRow
          item={item}
          orderId={orderId}
          onCancel={() => setMode("view")}
        />
      </tr>
    );
  }

  return (
    <tr
      className="border-b border-border table-row-hover"
      data-ocid={`share-item-row-${item.id}`}
    >
      <td className="px-3 py-3 text-sm text-foreground font-medium min-w-0">
        <div className="break-words leading-snug">{product.name}</div>
        {product.brand && (
          <div className="text-xs text-muted-foreground mt-0.5 truncate">
            {product.brand}
          </div>
        )}
      </td>
      <td className="px-3 py-3 text-sm text-foreground text-right tabular-nums whitespace-nowrap">
        {formatQty(item.quantity, product)}
      </td>
      <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
        {product.unit_splittable ? "" : ""}
      </td>
      <td className="px-3 py-3 text-sm text-foreground text-right tabular-nums whitespace-nowrap">
        {product.unit_splittable
          ? `${formatCurrency(product.price_per_unit_incl_tax)} / ${product.unit_volume_weight} ${unitMeasureLabel(product.unit_measure)}`
          : formatCurrency(product.price_per_unit_incl_tax)}
      </td>
      <td className="px-3 py-3 text-sm font-semibold text-foreground text-right tabular-nums whitespace-nowrap">
        <div className="flex items-center justify-end gap-1.5">
          <span>{formatCurrency(lineTotal)}</span>
          {isOpen && (
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                aria-label="Edit item"
                onClick={() => setMode("edit")}
                className="p-3 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors duration-200 min-h-[48px] min-w-[48px] flex items-center justify-center"
                data-ocid={`share-item-edit-${item.id}`}
              >
                <Pencil size={13} />
              </button>
              <button
                type="button"
                aria-label="Remove item"
                onClick={() => setMode("delete")}
                className="p-3 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors duration-200 min-h-[48px] min-w-[48px] flex items-center justify-center"
                data-ocid={`share-item-remove-${item.id}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

// ─── Mobile card version of active item ──────────────────────────────────────

function ActiveItemCard({
  item,
  product,
  orderId,
  isOpen,
}: {
  item: OrderItemPublic;
  product: ProductPublic | undefined;
  orderId: bigint;
  isOpen: boolean;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "delete">("view");
  const update = useUpdateOrderItem();
  const del = useDeleteOrderItem();
  const [qty, setQty] = useState(item.quantity.toString());

  if (!product) return null;

  const resolvedProduct = product;
  const lineTotal = computeLineTotal(item.quantity, resolvedProduct);

  function handleSave() {
    const parsed = Number.parseFloat(qty);
    if (Number.isNaN(parsed) || parsed <= 0) {
      toast.error("Enter a valid quantity");
      return;
    }
    if (!resolvedProduct.unit_splittable && parsed % 1 !== 0) {
      toast.error("Whole units only");
      return;
    }
    if (
      resolvedProduct.unit_splittable &&
      parsed > resolvedProduct.unit_volume_weight
    ) {
      const measure = unitMeasureLabel(resolvedProduct.unit_measure);
      toast.error(
        `Maximum is ${resolvedProduct.unit_volume_weight} ${measure}`,
      );
      return;
    }
    update.mutate(
      { id: item.id, quantity: parsed, orderId },
      {
        onSuccess: () => {
          toast.success("Updated");
          setMode("view");
        },
        onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
      },
    );
  }

  function handleDelete() {
    del.mutate(
      { id: item.id, orderId },
      {
        onSuccess: () => toast.success("Removed"),
        onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
      },
    );
    setMode("view");
  }

  return (
    <div
      className="border-b border-border py-3 px-0"
      data-ocid={`share-card-${item.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground break-words">
            {product.name}
          </p>
          {product.brand && (
            <p className="text-xs text-muted-foreground">{product.brand}</p>
          )}
          <p className="text-xs text-muted-foreground mt-0.5">
            {formatQty(item.quantity, product)} ×{" "}
            {product.unit_splittable
              ? `${formatCurrency(product.price_per_unit_incl_tax)} / ${product.unit_volume_weight} ${unitMeasureLabel(product.unit_measure)}`
              : formatCurrency(product.price_per_unit_incl_tax)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-semibold text-foreground tabular-nums">
            {formatCurrency(lineTotal)}
          </p>
          {isOpen && mode === "view" && (
            <div className="flex items-center gap-1 mt-1 justify-end">
              <button
                type="button"
                aria-label="Edit"
                onClick={() => setMode("edit")}
                className="p-3 rounded text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors duration-200 min-h-[48px] min-w-[48px] flex items-center justify-center"
                data-ocid={`card-edit-${item.id}`}
              >
                <Pencil size={13} />
              </button>
              <button
                type="button"
                aria-label="Remove"
                onClick={() => setMode("delete")}
                className="p-3 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors duration-200 min-h-[48px] min-w-[48px] flex items-center justify-center"
                data-ocid={`card-remove-${item.id}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
          )}
        </div>
      </div>

      {mode === "edit" && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            step={getQuantityStep(product)}
            min={getQuantityStep(product)}
            max={
              product.unit_splittable ? product.unit_volume_weight : undefined
            }
            className="form-input w-24 h-8 text-sm"
            aria-label="Quantity"
            data-ocid={`card-qty-input-${item.id}`}
          />
          <span className="text-xs text-muted-foreground">
            {unitMeasureLabel(product.unit_measure)}
          </span>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={update.isPending}
            data-ocid={`card-save-${item.id}`}
          >
            Save
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode("view")}>
            <X size={13} />
          </Button>
        </div>
      )}

      {mode === "delete" && (
        <div className="mt-2 flex items-center gap-2">
          <span className="text-xs text-destructive font-medium">
            Remove this item?
          </span>
          <Button
            size="sm"
            variant="destructive"
            onClick={handleDelete}
            disabled={del.isPending}
            data-ocid={`card-delete-confirm-${item.id}`}
          >
            Remove
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setMode("view")}>
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

// ─── Totals panel ─────────────────────────────────────────────────────────────

function TotalsPanel({
  subtotal,
  shippingShare,
  participantCount,
  shippingCost,
}: {
  subtotal: number;
  shippingShare: number | undefined;
  participantCount: number;
  shippingCost: number | undefined;
}) {
  const total = subtotal + (shippingShare ?? 0);

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3 shadow-subtle">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="tabular-nums font-medium text-foreground">
          {formatCurrency(subtotal)}
        </span>
      </div>

      {shippingCost !== undefined && shippingShare !== undefined && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Shipping split{" "}
            {participantCount > 0 && (
              <span className="text-xs">
                (1 of {participantCount} participants)
              </span>
            )}
          </span>
          <span className="tabular-nums font-medium text-foreground">
            {formatCurrency(shippingShare)}
          </span>
        </div>
      )}

      <div className="border-t border-border pt-3 flex items-center justify-between">
        <span className="font-display font-semibold text-foreground text-base">
          Total
        </span>
        <span
          className="font-display font-bold text-foreground text-xl tabular-nums"
          data-ocid="share-grand-total"
        >
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
}

// ─── Removed items section ────────────────────────────────────────────────────

function RemovedItemsSection({
  items,
  productMap,
}: {
  items: OrderItemPublic[];
  productMap: Map<string, ProductPublic>;
}) {
  const [open, setOpen] = useState(false);

  if (items.length === 0) return null;

  return (
    <div className="mt-4" data-ocid="removed-items-section">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") setOpen((v) => !v);
        }}
        className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors duration-200 w-full py-2"
        aria-expanded={open}
        data-ocid="removed-items-toggle"
      >
        {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        Removed items ({items.length})
      </button>

      {open && (
        <div className="mt-2 border border-border rounded-lg overflow-hidden divide-y divide-border">
          {items.map((item) => {
            const product = productMap.get(item.productId.toString());
            return (
              <div
                key={item.id.toString()}
                className="px-4 py-3 bg-muted/20"
                data-ocid={`removed-item-${item.id}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-muted-foreground line-through truncate">
                      {product?.name ?? `Product #${item.productId}`}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Qty:{" "}
                      {product
                        ? product.unit_splittable
                          ? `${item.quantity} ${unitMeasureLabel(product.unit_measure)}`
                          : `${Math.round(item.quantity)} × ${unitMeasureLabel(product.unit_measure)}`
                        : item.quantity}
                    </p>
                    {item.removedReason && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Reason: {item.removedReason}
                      </p>
                    )}
                  </div>
                  <Badge className="badge-status-destructive shrink-0 text-xs">
                    Removed by admin
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Page skeleton ────────────────────────────────────────────────────────────

function PageSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="flex items-center gap-3">
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="space-y-1">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      {Array.from({ length: 3 }, (_, i) => `skel-${i}`).map((k) => (
        <Skeleton key={k} className="h-12 w-full rounded-lg" />
      ))}
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function MyOrderSharePage() {
  const { orderId } = useParams({ strict: false }) as { orderId: string };
  const orderIdBig = BigInt(orderId ?? "0");

  const { data: orderRaw, isLoading: orderLoading } = useOrder(orderIdBig);
  const order = orderRaw as unknown as OrderPublic | null;

  const { data: itemsRaw, isLoading: itemsLoading } =
    useMyOrderItems(orderIdBig);
  const items = (itemsRaw as unknown as OrderItemPublic[]) ?? [];

  const { data: summariesRaw } = useOrderSummaries(orderIdBig);
  const summaries =
    (summariesRaw as unknown as import("../../backend").OrderSummary[]) ?? [];

  const { data: productsRaw, isLoading: productsLoading } = useProductsList(
    order ? order.supplierId : undefined,
  );
  const products = (productsRaw as unknown as ProductPublic[]) ?? [];

  const isLoading = orderLoading || itemsLoading || productsLoading;

  // Build product map
  const productMap = useMemo<Map<string, ProductPublic>>(() => {
    const m = new Map<string, ProductPublic>();
    for (const p of products) m.set(p.id.toString(), p);
    return m;
  }, [products]);

  // Split active vs removed
  const activeItems = useMemo(
    () => items.filter((i) => i.status === OrderItemStatus.active),
    [items],
  );
  const removedItems = useMemo(
    () => items.filter((i) => i.status === OrderItemStatus.removed_by_admin),
    [items],
  );

  // Compute totals
  const subtotal = useMemo(
    () =>
      activeItems.reduce((acc, item) => {
        const p = productMap.get(item.productId.toString());
        if (!p) return acc;
        return acc + computeLineTotal(item.quantity, p);
      }, 0),
    [activeItems, productMap],
  );

  // Active orderers count — take max from any summary row
  const activeOrderersCount = useMemo(() => {
    if (!summaries || summaries.length === 0) return 0;
    return Math.max(...summaries.map((s) => Number(s.activeOrderersCount)));
  }, [summaries]);

  const shippingCost = order?.shippingCost;
  const shippingShare =
    shippingCost !== undefined && activeOrderersCount > 0
      ? shippingCost / activeOrderersCount
      : undefined;

  const isOpen = order ? !order.closed : false;

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <PageSkeleton />
      </div>
    );
  }

  if (!order) {
    return (
      <div
        className="max-w-2xl mx-auto px-4 py-8 flex flex-col items-center gap-3 text-center py-20"
        data-ocid="share-error"
      >
        <AlertCircle size={36} className="text-destructive/60" />
        <p className="font-display font-semibold text-foreground">
          Order not found
        </p>
        <Link to="/orders" className="text-sm text-primary hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pb-32 sm:pb-8 pt-6 space-y-5">
      {/* Back link */}
      <Link
        to="/orders/$orderId"
        params={{ orderId }}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
        data-ocid="share-back-link"
      >
        <ChevronLeft size={15} />
        Order details
      </Link>

      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="font-display font-bold text-2xl text-foreground">
            My Order Share
          </h1>
          {isOpen ? (
            <Badge
              className="badge-status-primary"
              data-ocid="share-status-open"
            >
              Open
            </Badge>
          ) : (
            <Badge
              className="badge-status-destructive"
              data-ocid="share-status-closed"
            >
              Closed
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{order.description}</p>
      </div>

      {/* Empty state */}
      {activeItems.length === 0 && removedItems.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-16 text-center space-y-3"
          data-ocid="share-empty"
        >
          <ShoppingCart size={40} className="text-muted-foreground/40" />
          <p className="font-display font-semibold text-foreground">
            Nothing added yet
          </p>
          <p className="text-sm text-muted-foreground max-w-xs">
            You haven't added anything to this order yet.
          </p>
          {isOpen && (
            <Button asChild data-ocid="share-browse-products">
              <Link to="/orders/$orderId/catalog" params={{ orderId }}>
                Browse Products
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden sm:block border border-border rounded-lg overflow-hidden">
            <table
              className="w-full table-compact"
              data-ocid="share-items-table"
            >
              <thead>
                <tr className="bg-muted/40 border-b border-border">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Product
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Qty
                  </th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Unit
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Price/unit
                  </th>
                  <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {activeItems.map((item) => (
                  <ActiveItemRow
                    key={item.id.toString()}
                    item={item}
                    product={productMap.get(item.productId.toString())}
                    orderId={orderIdBig}
                    isOpen={isOpen}
                  />
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile card list */}
          <div
            className="sm:hidden border border-border rounded-lg px-4"
            data-ocid="share-items-cards"
          >
            {activeItems.map((item) => (
              <ActiveItemCard
                key={item.id.toString()}
                item={item}
                product={productMap.get(item.productId.toString())}
                orderId={orderIdBig}
                isOpen={isOpen}
              />
            ))}
          </div>

          {/* Removed items */}
          <RemovedItemsSection items={removedItems} productMap={productMap} />

          {/* Totals — sticky on mobile, inline on desktop */}
          <div
            className="fixed bottom-0 left-0 right-0 sm:static p-4 sm:p-0 bg-background sm:bg-transparent border-t border-border sm:border-0 z-20"
            data-ocid="share-totals"
          >
            <div className="max-w-2xl mx-auto">
              <TotalsPanel
                subtotal={subtotal}
                shippingShare={shippingShare}
                participantCount={activeOrderersCount}
                shippingCost={shippingCost}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
