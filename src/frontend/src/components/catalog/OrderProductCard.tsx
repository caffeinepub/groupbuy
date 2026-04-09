import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  cn,
  computeLineTotal,
  formatCurrency,
  getQuantityHelperText,
  getQuantityInputLabel,
  getQuantityStep,
  unitMeasureLabel,
} from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Package,
  Sigma,
  SplitSquareHorizontal,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { ProductPublic } from "../../backend";
import {
  useAddOrderItem,
  useDeleteOrderItem,
  useUpdateOrderItem,
} from "../../hooks/useOrderItems";
import type { OrderItem, OrderSummary } from "../../types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(value: number): string {
  return value.toLocaleString("sv-SE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Validate raw quantity string for a product.
 *
 * Splittable: quantity is in native measure (kg/L). Must be > 0 and <= unit_volume_weight.
 * Non-splittable: quantity must be a whole number >= 1.
 */
function validateQuantity(raw: string, product: ProductPublic): string | null {
  const val = Number.parseFloat(raw);
  if (Number.isNaN(val) || val <= 0) return "Quantity must be greater than 0.";

  if (product.unit_splittable) {
    if (val > product.unit_volume_weight) {
      const measure = unitMeasureLabel(product.unit_measure);
      return `Maximum is ${product.unit_volume_weight} ${measure} (one full unit).`;
    }
    return null;
  }

  // Non-splittable: whole units only
  if (!Number.isInteger(val))
    return "This product requires whole units only — no fractions allowed.";
  return null;
}

// ─── Package Progress Bar ─────────────────────────────────────────────────────

interface PackageProgressProps {
  summary: OrderSummary;
  product: ProductPublic;
}

function PackageProgress({ summary, product }: PackageProgressProps) {
  const unitsPerPkg = Number(product.units_per_package);
  const measure = unitMeasureLabel(product.unit_measure);
  const orderers = Number(summary.activeOrderersCount);

  if (product.unit_splittable) {
    // For splittable products: quantity is stored as native measure (kg/L).
    // totalUnitsOrdered = sum of native measure amounts.
    // One "package" = unit_volume_weight kg/L.
    const volWeight = product.unit_volume_weight;
    const totalNative = summary.totalUnitsOrdered; // already in kg/L
    const inCurrentPackage = totalNative % volWeight;
    const missingForNext =
      inCurrentPackage > 0 ? volWeight - inCurrentPackage : 0;
    // If total fills exactly, show 100% on the bar; otherwise show progress within current package
    const barPct =
      totalNative > 0 && inCurrentPackage === 0
        ? 100
        : Math.min((inCurrentPackage / volWeight) * 100, 100);
    const isComplete = inCurrentPackage === 0 && totalNative > 0;

    return (
      <div className="space-y-2">
        <div
          className="package-progress-bar"
          aria-label="Package fill progress"
        >
          <div
            className={cn(
              "package-progress-fill",
              isComplete ? "bg-primary" : "bg-accent",
            )}
            style={{ width: `${barPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {totalNative} {measure} ordered
          </span>
          <span className="flex items-center gap-1">
            <Users size={11} />
            {orderers} {orderers === 1 ? "person" : "people"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isComplete ? (
            <span className="badge-status-primary text-[10px] flex items-center gap-1">
              <CheckCircle2 size={10} />
              Package complete
            </span>
          ) : (
            <>
              <span className="badge-status-accent text-[10px] flex items-center gap-1">
                <AlertCircle size={10} />
                Incomplete
              </span>
              {missingForNext > 0 && (
                <span className="text-[11px] text-accent font-medium">
                  {missingForNext} {measure} more to fill bag
                </span>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  // Non-splittable: progress in physical units
  const packagesToOrder = Number(summary.packagesToOrder);
  const capacity = Math.max(packagesToOrder * unitsPerPkg, unitsPerPkg);
  const fillPct = Math.min((summary.totalUnitsOrdered / capacity) * 100, 100);

  return (
    <div className="space-y-2">
      <div className="package-progress-bar" aria-label="Package fill progress">
        <div
          className={cn(
            "package-progress-fill",
            summary.orderableAsIs ? "bg-primary" : "bg-accent",
          )}
          style={{ width: `${fillPct}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {summary.totalUnitsOrdered} / {unitsPerPkg}{" "}
          {unitsPerPkg === 1 ? "unit" : "units"} per pkg
        </span>
        <span className="flex items-center gap-1">
          <Users size={11} />
          {orderers} {orderers === 1 ? "person" : "people"}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {summary.orderableAsIs ? (
          <span className="badge-status-primary text-[10px] flex items-center gap-1">
            <CheckCircle2 size={10} />
            Package complete
          </span>
        ) : (
          <>
            <span className="badge-status-accent text-[10px] flex items-center gap-1">
              <AlertCircle size={10} />
              Incomplete
            </span>
            {summary.unitsMissingForFullPackage > 0 && (
              <span className="text-[11px] text-accent font-medium">
                {summary.unitsMissingForFullPackage} more needed
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Quantity Drawer ─────────────────────────────────────────────────────────

interface QuantityDrawerProps {
  product: ProductPublic;
  orderId: bigint;
  existingItem: OrderItem | undefined;
  open: boolean;
  onClose: () => void;
}

function QuantityDrawer({
  product,
  orderId,
  existingItem,
  open,
  onClose,
}: QuantityDrawerProps) {
  const splittable = product.unit_splittable;
  const measureLabel = unitMeasureLabel(product.unit_measure);
  const isEditing = existingItem !== undefined;

  const [rawQty, setRawQty] = useState(
    existingItem ? String(existingItem.quantity) : "",
  );
  const [fieldError, setFieldError] = useState<string | null>(null);

  const addItem = useAddOrderItem();
  const updateItem = useUpdateOrderItem();
  const deleteItem = useDeleteOrderItem();

  const isBusy =
    addItem.isPending || updateItem.isPending || deleteItem.isPending;

  const inputLabel = getQuantityInputLabel(product);
  const inputStep = getQuantityStep(product);
  const helperText = getQuantityHelperText(product);
  const inputMin = inputStep;

  function handleSave() {
    const err = validateQuantity(rawQty, product);
    if (err) {
      setFieldError(err);
      return;
    }
    setFieldError(null);
    const qty = Number.parseFloat(rawQty);

    if (isEditing && existingItem) {
      updateItem.mutate(
        { id: existingItem.id, quantity: qty, orderId },
        {
          onSuccess: () => {
            toast.success("Quantity updated.");
            onClose();
          },
          onError: (e) =>
            toast.error(e instanceof Error ? e.message : "Failed to update."),
        },
      );
    } else {
      addItem.mutate(
        { orderId: orderId, productId: product.id, quantity: qty },
        {
          onSuccess: () => {
            toast.success("Added to your share.");
            onClose();
          },
          onError: (e) =>
            toast.error(e instanceof Error ? e.message : "Failed to add."),
        },
      );
    }
  }

  function handleRemove() {
    if (!existingItem) return;
    deleteItem.mutate(
      { id: existingItem.id, orderId },
      {
        onSuccess: () => {
          toast.success("Removed from your share.");
          onClose();
        },
        onError: (e) =>
          toast.error(e instanceof Error ? e.message : "Failed to remove."),
      },
    );
  }

  // Compute estimated line total for preview
  const previewQty = Number.parseFloat(rawQty);
  const estimatedTotal =
    rawQty && !Number.isNaN(previewQty) && previewQty > 0
      ? computeLineTotal(previewQty, product)
      : null;

  return (
    <Drawer
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DrawerContent>
        <DrawerHeader className="pb-2">
          <DrawerTitle className="text-base font-semibold leading-tight">
            {isEditing ? "Edit quantity" : "Add to my share"}
          </DrawerTitle>
          <p className="text-sm text-muted-foreground line-clamp-2 mt-0.5">
            {product.name}
          </p>
        </DrawerHeader>

        <div className="px-4 pb-8 space-y-5">
          {/* Pricing reminder */}
          <div className="bg-muted/40 rounded-lg px-4 py-3 text-sm flex justify-between items-center">
            <span className="text-muted-foreground">
              {splittable
                ? `Price / unit (${product.unit_volume_weight} ${measureLabel}, incl. tax)`
                : "Price / unit (incl. tax)"}
            </span>
            <span className="font-semibold text-foreground">
              {formatPrice(product.price_per_unit_incl_tax)} kr
            </span>
          </div>

          {/* Quantity input */}
          <div className="form-group">
            <Label htmlFor="qty-input" className="form-label">
              {inputLabel}
            </Label>
            <Input
              id="qty-input"
              type="number"
              inputMode={splittable ? "decimal" : "numeric"}
              step={inputStep}
              min={inputMin}
              max={splittable ? product.unit_volume_weight : undefined}
              value={rawQty}
              onChange={(e) => {
                setRawQty(e.target.value);
                setFieldError(null);
              }}
              className={cn(
                "h-11 text-base",
                fieldError && "border-destructive",
              )}
              placeholder={
                splittable ? `e.g. ${product.unit_volume_weight / 2}` : "e.g. 1"
              }
              data-ocid="qty-input"
              disabled={isBusy}
            />
            {fieldError && (
              <p className="form-error flex items-center gap-1">
                <AlertCircle size={12} />
                {fieldError}
              </p>
            )}
            <p className="text-xs text-muted-foreground">{helperText}</p>
          </div>

          {/* Estimated line total */}
          {estimatedTotal !== null && (
            <div className="bg-primary/5 border border-primary/20 rounded-lg px-4 py-3 text-sm">
              <span className="text-muted-foreground">Estimated total: </span>
              <span className="font-semibold text-foreground">
                {formatPrice(estimatedTotal)} kr
              </span>
              {splittable && (
                <span className="text-xs text-muted-foreground ml-2">
                  ({previewQty} {measureLabel} of {product.unit_volume_weight}{" "}
                  {measureLabel})
                </span>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-3">
            <Button
              onClick={handleSave}
              disabled={isBusy || rawQty.trim() === ""}
              className="w-full h-11"
              data-ocid="qty-save-btn"
            >
              {isEditing ? "Update quantity" : "Add to my share"}
            </Button>

            {isEditing && (
              <Button
                variant="ghost"
                onClick={handleRemove}
                disabled={isBusy}
                className="w-full h-11 text-destructive hover:text-destructive hover:bg-destructive/10"
                data-ocid="qty-remove-btn"
              >
                Remove from share
              </Button>
            )}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

// ─── OrderProductCard ─────────────────────────────────────────────────────────

export interface OrderProductCardProps {
  product: ProductPublic;
  summary: OrderSummary | undefined;
  myItem: OrderItem | undefined;
  orderId: bigint;
  orderClosed: boolean;
}

export function OrderProductCard({
  product,
  summary,
  myItem,
  orderId,
  orderClosed,
}: OrderProductCardProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const unitsPerPkg = Number(product.units_per_package);
  const measureLabel = unitMeasureLabel(product.unit_measure);
  const hasMyItem = myItem !== undefined;
  const canAct = !orderClosed;

  // Format "my quantity" label based on scenario
  const myQtyDisplay = hasMyItem
    ? product.unit_splittable
      ? `${myItem.quantity} ${measureLabel}`
      : `${myItem.quantity} × ${measureLabel}`
    : null;

  return (
    <>
      <article
        className="catalog-card catalog-card-hover flex flex-col"
        data-ocid={`order-product-card-${product.id}`}
      >
        {/* Image / placeholder */}
        <div className="relative h-36 bg-muted/40 flex items-center justify-center overflow-hidden">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <Package size={40} className="text-muted-foreground/30" />
          )}

          {/* Product group badge */}
          <span className="absolute top-2 left-2 badge-status-primary text-[10px] uppercase tracking-wide">
            {product.product_group}
          </span>

          {/* Splittable badge */}
          {product.unit_splittable && (
            <span
              className="absolute top-2 right-2 badge-status bg-accent/15 text-accent border border-accent/25 text-[10px]"
              title="You can order a partial amount of this unit"
            >
              <SplitSquareHorizontal size={10} />
              Splittable
            </span>
          )}

          {/* "In my share" indicator */}
          {hasMyItem && (
            <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground text-[10px] font-semibold rounded-full px-2 py-0.5 shadow-subtle">
              In my share
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-col flex-1 p-4 gap-3">
          {/* Name + brand */}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-2">
              {product.name}
            </h3>
            {product.brand && (
              <p className="text-xs text-muted-foreground mt-0.5">
                {product.brand}
              </p>
            )}
          </div>

          {/* Meta */}
          <div className="flex flex-wrap gap-1.5 items-center">
            <Badge
              variant="outline"
              className="table-cell-mono text-[10px] py-0"
            >
              #{product.article_number}
            </Badge>
          </div>

          {/* Package info row */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Package size={12} />
              {unitsPerPkg} {unitsPerPkg === 1 ? "unit" : "units"} / pkg
            </span>
            <span className="flex items-center gap-1">
              <Sigma size={12} />
              {product.unit_volume_weight} {measureLabel} / unit
            </span>
          </div>

          {/* Pricing */}
          <div className="price-stack border-t border-border pt-3">
            <div>
              <p className="price-label">
                {product.unit_splittable
                  ? `Price / unit (${product.unit_volume_weight} ${measureLabel}, incl. tax)`
                  : "Price / unit (incl. tax)"}
              </p>
              <p className="price-value">
                {formatPrice(product.price_per_unit_incl_tax)} kr
              </p>
            </div>
            {unitsPerPkg > 1 && (
              <div>
                <p className="price-label">
                  Price / package ({unitsPerPkg} units)
                </p>
                <p className="text-sm font-medium text-foreground">
                  {formatPrice(product.price_per_package_incl_tax)} kr
                </p>
              </div>
            )}
            <p className="text-[10px] text-muted-foreground/70">
              Excl. tax: {formatPrice(product.price_per_unit_excl_tax)} kr · VAT{" "}
              {Math.round(product.tax_rate * 100)}% · Comp. price:{" "}
              {formatPrice(product.comparison_price_incl_tax)} kr/{measureLabel}
            </p>
          </div>

          {/* Package Progress */}
          {summary ? (
            <div className="border-t border-border pt-3">
              <PackageProgress summary={summary} product={product} />
            </div>
          ) : (
            <div className="border-t border-border pt-3 text-xs text-muted-foreground">
              No orders yet — be the first!
            </div>
          )}

          {/* My share status + actions */}
          <div className="mt-auto pt-2 space-y-2">
            {hasMyItem && myQtyDisplay && (
              <div className="text-xs bg-primary/8 border border-primary/20 rounded-md px-3 py-1.5 text-foreground font-medium">
                Your quantity:{" "}
                <span className="text-primary">{myQtyDisplay}</span>
              </div>
            )}

            {canAct ? (
              <Button
                variant={hasMyItem ? "outline" : "default"}
                size="sm"
                className="w-full"
                onClick={() => setDrawerOpen(true)}
                data-ocid={
                  hasMyItem
                    ? `edit-item-btn-${product.id}`
                    : `add-item-btn-${product.id}`
                }
              >
                {hasMyItem ? "Edit" : "Add to my share"}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="w-full opacity-50 cursor-not-allowed"
                disabled
                data-ocid={`item-btn-closed-${product.id}`}
              >
                Order closed
              </Button>
            )}
          </div>

          {/* External link */}
          {product.product_url && (
            <a
              href={product.product_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs text-primary hover:underline"
              data-ocid={`product-link-${product.id}`}
            >
              <ExternalLink size={12} />
              View product page
            </a>
          )}
        </div>
      </article>

      {/* Quantity drawer */}
      {drawerOpen && (
        <QuantityDrawer
          product={product}
          orderId={orderId}
          existingItem={myItem}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
        />
      )}
    </>
  );
}
