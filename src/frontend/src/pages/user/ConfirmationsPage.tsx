import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  ChevronRight,
  PackageCheck,
  ShoppingBag,
} from "lucide-react";
import type {
  OrderConfirmation,
  OrderPublic,
  SupplierPublic,
} from "../../backend";
import { useMyConfirmations } from "../../hooks/useConfirmations";
import { useOrdersList } from "../../hooks/useOrders";
import { useSuppliersList } from "../../hooks/useSuppliers";
import { formatOrderDate } from "../../lib/utils";

// ─── Skeleton loader ──────────────────────────────────────────────────────────

function ConfirmationsSkeleton() {
  return (
    <div className="space-y-3" data-ocid="confirmations-skeleton">
      {Array.from({ length: 3 }, (_, i) => `skel-${i}`).map((k) => (
        <div
          key={k}
          className="border border-border rounded-xl p-4 flex items-center justify-between gap-4 animate-pulse"
        >
          <div className="space-y-2 flex-1 min-w-0">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-8 w-28 shrink-0" />
        </div>
      ))}
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div
      className="flex flex-col items-center justify-center py-20 text-center space-y-4"
      data-ocid="confirmations-empty"
    >
      <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center">
        <PackageCheck size={28} className="text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <p className="font-display font-semibold text-foreground text-lg">
          No confirmations yet
        </p>
        <p className="text-sm text-muted-foreground max-w-xs">
          Confirmations are generated when an order closes. Check back after a
          group buy has completed.
        </p>
      </div>
      <Button asChild variant="outline" data-ocid="confirmations-browse-orders">
        <Link to="/orders">Browse open orders</Link>
      </Button>
    </div>
  );
}

// ─── Confirmation row ─────────────────────────────────────────────────────────

function ConfirmationRow({
  id,
  orderDescription,
  supplierName,
  closingDate,
}: {
  id: bigint;
  orderDescription: string;
  supplierName: string;
  closingDate: string;
}) {
  return (
    <Link
      to="/confirmations/$confirmationId"
      params={{ confirmationId: id.toString() }}
      className="block border border-border rounded-xl p-4 bg-card hover:border-primary/40 hover:shadow-sm transition-all duration-200 group"
      data-ocid={`confirmation-row-${id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display font-semibold text-foreground text-sm leading-snug break-words">
              {orderDescription}
            </h3>
            <Badge className="badge-status-primary shrink-0 text-xs">
              Confirmed
            </Badge>
          </div>

          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1">
              <ShoppingBag size={11} />
              {supplierName}
            </span>
            <span className="flex items-center gap-1">
              <CalendarDays size={11} />
              Closed {formatOrderDate(closingDate)}
            </span>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-1 text-sm font-medium text-primary group-hover:translate-x-0.5 transition-transform duration-200">
          View
          <ChevronRight size={15} />
        </div>
      </div>
    </Link>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ConfirmationsPage() {
  const { data: confirmationsRaw, isLoading: confirmationsLoading } =
    useMyConfirmations();
  const { data: ordersRaw, isLoading: ordersLoading } = useOrdersList();
  const { data: suppliersRaw, isLoading: suppliersLoading } =
    useSuppliersList();

  const isLoading = confirmationsLoading || ordersLoading || suppliersLoading;

  const confirmations =
    (confirmationsRaw as unknown as OrderConfirmation[]) ?? [];
  const orders = (ordersRaw as unknown as OrderPublic[]) ?? [];
  const suppliers = (suppliersRaw as unknown as SupplierPublic[]) ?? [];

  // Build lookup maps
  const orderMap = new Map(orders.map((o) => [o.id.toString(), o]));
  const supplierMap = new Map(suppliers.map((s) => [s.id.toString(), s]));

  return (
    <div
      className="max-w-2xl mx-auto px-4 py-6 space-y-5"
      data-ocid="confirmations-page"
    >
      {/* Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <PackageCheck size={22} className="text-primary" />
          <h1 className="font-display font-bold text-2xl text-foreground">
            My Confirmations
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Your order confirmations from closed group buys.
        </p>
      </div>

      {/* Content */}
      {isLoading ? (
        <ConfirmationsSkeleton />
      ) : confirmations.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3" data-ocid="confirmations-list">
          {confirmations.map((c) => {
            const order = orderMap.get(c.orderId.toString());
            const supplier = order
              ? supplierMap.get(order.supplierId.toString())
              : undefined;
            return (
              <ConfirmationRow
                key={c.id.toString()}
                id={c.id}
                orderDescription={order?.description ?? `Order #${c.orderId}`}
                supplierName={supplier?.name ?? "Unknown supplier"}
                closingDate={order?.closingDate ?? ""}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
