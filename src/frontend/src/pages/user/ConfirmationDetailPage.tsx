import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useParams } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  CreditCard,
  MapPin,
  PackageCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type {
  OrderConfirmation,
  OrderPublic,
  SupplierPublic,
} from "../../backend";
import { useConfirmation } from "../../hooks/useConfirmations";
import { useOrder } from "../../hooks/useOrders";
import { useSupplier } from "../../hooks/useSuppliers";
import { formatCurrency, formatOrderDate } from "../../lib/utils";

// ─── Helpers ──────────────────────────────────────────────────────────────────

interface ParsedConfirmation {
  activeItems: Array<{
    productName: string;
    quantity: number;
    unitMeasure: string;
    unitPrice: number;
    lineTotal: number;
  }>;
  removedItems: Array<{
    productName: string;
    quantity: number;
    unitMeasure: string;
    removedReason: string;
    removedBy: string;
    removedAt: string;
  }>;
  subtotal: number;
  shippingShare: number;
  grandTotal: number;
}

/**
 * Parse the plain-text confirmation format from the backend into structured
 * data for display. Falls back gracefully if the text doesn't match the
 * expected format.
 */
function parseConfirmationText(text: string): ParsedConfirmation | null {
  try {
    const lines = text.split("\n").map((l) => l.trim());

    const activeItems: ParsedConfirmation["activeItems"] = [];
    const removedItems: ParsedConfirmation["removedItems"] = [];
    let subtotal = 0;
    let shippingShare = 0;
    let grandTotal = 0;

    let section: "none" | "items" | "removed" | "totals" = "none";

    for (const line of lines) {
      if (!line) continue;

      // Section headers — case-insensitive to handle ALL-CAPS backend format
      const lineLower = line.toLowerCase().trim();
      if (
        line.startsWith("# Your Items") ||
        lineLower === "your items" ||
        lineLower === "--- your items ---"
      ) {
        section = "items";
        continue;
      }
      if (
        line.startsWith("# Removed") ||
        lineLower.startsWith("removed items") ||
        lineLower === "--- removed items ---"
      ) {
        section = "removed";
        continue;
      }
      if (
        line.startsWith("# Order Totals") ||
        lineLower === "order totals" ||
        lineLower === "totals" ||
        lineLower === "--- totals ---"
      ) {
        section = "totals";
        continue;
      }

      // Skip header/divider lines
      if (line.startsWith("---") || line.startsWith("===")) continue;
      if (line.startsWith("Order Confirmation") || line.startsWith("Order:"))
        continue;

      if (section === "items") {
        // Format: "ProductName | qty unit | price | total"
        // or: "ProductName: qty unit @ price = total"
        const pipeMatch = line.match(
          /^(.+?)\s*\|\s*([\d.]+)\s*(\w+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)$/,
        );
        if (pipeMatch) {
          activeItems.push({
            productName: pipeMatch[1].trim(),
            quantity: Number(pipeMatch[2]),
            unitMeasure: pipeMatch[3],
            unitPrice: Number(pipeMatch[4]),
            lineTotal: Number(pipeMatch[5]),
          });
          continue;
        }
        const colonMatch = line.match(
          /^(.+?):\s*([\d.]+)\s*(\w+)\s*@\s*([\d.]+)\s*=\s*([\d.]+)$/,
        );
        if (colonMatch) {
          activeItems.push({
            productName: colonMatch[1].trim(),
            quantity: Number(colonMatch[2]),
            unitMeasure: colonMatch[3],
            unitPrice: Number(colonMatch[4]),
            lineTotal: Number(colonMatch[5]),
          });
        }
      }

      if (section === "removed") {
        // Format: "ProductName | qty unit | reason | by | date"
        const pipeMatch = line.match(
          /^(.+?)\s*\|\s*([\d.]+)\s*(\w+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.+)$/,
        );
        if (pipeMatch) {
          removedItems.push({
            productName: pipeMatch[1].trim(),
            quantity: Number(pipeMatch[2]),
            unitMeasure: pipeMatch[3],
            removedReason: pipeMatch[4].trim(),
            removedBy: pipeMatch[5].trim(),
            removedAt: pipeMatch[6].trim(),
          });
        }
      }

      if (section === "totals") {
        const subtotalMatch = line.match(/subtotal[:\s]+([\d.]+)/i);
        if (subtotalMatch) subtotal = Number(subtotalMatch[1]);
        const shippingMatch = line.match(/(shipping|delivery)[:\s]+([\d.,]+)/i);
        if (shippingMatch)
          shippingShare = Number(shippingMatch[2].replace(",", "."));
        const totalMatch = line.match(/^total[:\s]+([\d.]+)/i);
        if (totalMatch) grandTotal = Number(totalMatch[1]);
      }
    }

    // If nothing parsed (new format or unexpected), return null
    if (activeItems.length === 0 && grandTotal === 0) return null;

    return { activeItems, removedItems, subtotal, shippingShare, grandTotal };
  } catch {
    return null;
  }
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function ConfirmationDetailSkeleton() {
  return (
    <div
      className="space-y-5 animate-pulse"
      data-ocid="confirmation-detail-skeleton"
    >
      <Skeleton className="h-4 w-32" />
      <div className="space-y-2">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-48" />
      </div>
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}

// ─── Items table ──────────────────────────────────────────────────────────────

function ItemsTable({
  items,
}: {
  items: ParsedConfirmation["activeItems"];
}) {
  return (
    <div className="overflow-x-auto -mx-px">
      <table className="w-full min-w-[360px] table-compact">
        <thead>
          <tr className="bg-muted/40 border-b border-border">
            <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Product
            </th>
            <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
              Qty
            </th>
            <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
              Unit price
            </th>
            <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={`${item.productName}-${item.quantity}`}
              className="border-b border-border last:border-0"
              data-ocid={`confirmation-item-${item.productName}`}
            >
              <td className="px-3 py-3 text-sm font-medium text-foreground min-w-0">
                <div className="break-words">{item.productName}</div>
              </td>
              <td className="px-3 py-3 text-sm text-foreground text-right tabular-nums whitespace-nowrap">
                {item.quantity} {item.unitMeasure}
              </td>
              <td className="px-3 py-3 text-sm text-muted-foreground text-right tabular-nums whitespace-nowrap">
                {formatCurrency(item.unitPrice)}
              </td>
              <td className="px-3 py-3 text-sm font-semibold text-foreground text-right tabular-nums whitespace-nowrap">
                {formatCurrency(item.lineTotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Removed items table ──────────────────────────────────────────────────────

function RemovedTable({
  items,
}: {
  items: ParsedConfirmation["removedItems"];
}) {
  if (items.length === 0) return null;

  return (
    <Card
      className="border-destructive/20 bg-destructive/5"
      data-ocid="confirmation-removed-section"
    >
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-semibold text-destructive flex items-center gap-2">
          <AlertTriangle size={15} />
          Removed Items
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          These items were removed from the final order.
        </p>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={`${item.productName}-${item.quantity}`}
              className="flex items-start gap-3 text-sm"
              data-ocid={`confirmation-removed-${item.productName}`}
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-muted-foreground line-through break-words">
                  {item.productName}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {item.quantity} {item.unitMeasure}
                </p>
                {item.removedReason && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Reason: {item.removedReason}
                  </p>
                )}
              </div>
              <Badge className="badge-status-destructive shrink-0 text-xs">
                Removed
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Totals panel ─────────────────────────────────────────────────────────────

function TotalsPanel({
  subtotal,
  shippingShare,
  grandTotal,
}: {
  subtotal: number;
  shippingShare: number;
  grandTotal: number;
}) {
  return (
    <Card data-ocid="confirmation-totals">
      <CardContent className="px-4 pt-4 pb-4 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Items subtotal</span>
          <span className="tabular-nums font-medium text-foreground">
            {formatCurrency(subtotal)}
          </span>
        </div>
        {shippingShare > 0 && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Truck size={13} />
              Delivery share
            </span>
            <span className="tabular-nums font-medium text-foreground">
              {formatCurrency(shippingShare)}
            </span>
          </div>
        )}
        <Separator />
        <div className="flex items-center justify-between">
          <span className="font-display font-semibold text-foreground">
            Total due
          </span>
          <span
            className="font-display font-bold text-foreground text-xl tabular-nums"
            data-ocid="confirmation-grand-total"
          >
            {formatCurrency(grandTotal)}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Raw text fallback ────────────────────────────────────────────────────────

function RawConfirmationText({ text }: { text: string }) {
  return (
    <Card data-ocid="confirmation-raw-text">
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-semibold text-foreground">
          Confirmation Details
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4">
        <pre className="text-sm text-foreground whitespace-pre-wrap font-mono leading-relaxed bg-muted/30 rounded-lg p-4 overflow-x-auto">
          {text}
        </pre>
      </CardContent>
    </Card>
  );
}

// ─── Info block ───────────────────────────────────────────────────────────────

function InfoBlock({
  icon,
  label,
  content,
}: {
  icon: React.ReactNode;
  label: string;
  content: string;
}) {
  return (
    <div className="flex items-start gap-3" data-ocid={`info-${label}`}>
      <div className="mt-0.5 text-muted-foreground">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-0.5">
          {label}
        </p>
        <p className="text-sm text-foreground whitespace-pre-wrap break-words">
          {content}
        </p>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ConfirmationDetailPage() {
  const { confirmationId } = useParams({ strict: false }) as {
    confirmationId: string;
  };
  const confirmationIdBig = BigInt(confirmationId ?? "0");

  const { data: confirmationRaw, isLoading: confirmationLoading } =
    useConfirmation(confirmationIdBig);
  const confirmation = confirmationRaw as unknown as OrderConfirmation | null;

  const orderId = confirmation ? confirmation.orderId : undefined;

  const { data: orderRaw, isLoading: orderLoading } = useOrder(orderId);
  const order = orderRaw as unknown as OrderPublic | null;

  const supplierId = order ? order.supplierId : null;
  const { data: supplierRaw, isLoading: supplierLoading } =
    useSupplier(supplierId);
  const supplier = supplierRaw as unknown as SupplierPublic | null;

  const isLoading =
    confirmationLoading ||
    (confirmation != null && (orderLoading || supplierLoading));

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6">
        <ConfirmationDetailSkeleton />
      </div>
    );
  }

  if (!confirmation) {
    return (
      <div
        className="max-w-2xl mx-auto px-4 py-8 flex flex-col items-center gap-3 text-center py-20"
        data-ocid="confirmation-not-found"
      >
        <AlertCircle size={36} className="text-destructive/60" />
        <p className="font-display font-semibold text-foreground">
          Confirmation not found
        </p>
        <Link
          to="/confirmations"
          className="text-sm text-primary hover:underline"
        >
          Back to confirmations
        </Link>
      </div>
    );
  }

  const parsed = parseConfirmationText(confirmation.confirmationText);

  return (
    <div
      className="max-w-2xl mx-auto px-4 py-6 space-y-5 pb-12"
      data-ocid="confirmation-detail-page"
    >
      {/* Back link */}
      <Link
        to="/confirmations"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
        data-ocid="confirmation-back-link"
      >
        <ChevronLeft size={15} />
        My Confirmations
      </Link>

      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 flex-wrap">
          <PackageCheck size={20} className="text-primary" />
          <h1 className="font-display font-bold text-2xl text-foreground leading-tight">
            Order Confirmation
          </h1>
          <Badge className="badge-status-primary">Confirmed</Badge>
        </div>
        {order && (
          <p className="text-sm text-muted-foreground pl-7">
            {order.description}
          </p>
        )}
      </div>

      {/* Order meta */}
      {(order || supplier) && (
        <Card data-ocid="confirmation-meta">
          <CardContent className="px-4 pt-4 pb-4 space-y-3">
            {supplier && (
              <div className="flex items-center gap-2 text-sm">
                <ShoppingBag size={14} className="text-muted-foreground" />
                <span className="font-medium text-foreground">
                  {supplier.name}
                </span>
              </div>
            )}
            {order && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CalendarDays size={14} />
                <span>Closed {formatOrderDate(order.closingDate)}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Structured content */}
      {parsed ? (
        <>
          {/* Your items */}
          <Card data-ocid="confirmation-items-card">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-semibold text-foreground">
                Your Items
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-4">
              {parsed.activeItems.length > 0 ? (
                <ItemsTable items={parsed.activeItems} />
              ) : (
                <p className="px-4 text-sm text-muted-foreground">
                  No active items found.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Removed items (only when present) */}
          {parsed.removedItems.length > 0 && (
            <RemovedTable items={parsed.removedItems} />
          )}

          {/* Totals */}
          {parsed.grandTotal > 0 && (
            <TotalsPanel
              subtotal={parsed.subtotal}
              shippingShare={parsed.shippingShare}
              grandTotal={parsed.grandTotal}
            />
          )}
        </>
      ) : (
        /* Fallback: render raw text if parsing fails */
        <RawConfirmationText text={confirmation.confirmationText} />
      )}

      {/* Payment & pickup info from order */}
      {(order?.paymentInfo || order?.pickupInfo) && (
        <Card data-ocid="confirmation-logistics">
          <CardHeader className="pb-2 pt-4 px-4">
            <CardTitle className="text-sm font-semibold text-foreground">
              Logistics
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-4">
            {order.paymentInfo && (
              <InfoBlock
                icon={<CreditCard size={15} />}
                label="Payment"
                content={order.paymentInfo}
              />
            )}
            {order.pickupInfo && (
              <InfoBlock
                icon={<MapPin size={15} />}
                label="Pickup / Delivery"
                content={order.pickupInfo}
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
