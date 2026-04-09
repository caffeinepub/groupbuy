import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useParams } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileText,
  History,
  Package,
  RefreshCw,
  Users,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { OrderItemStatus } from "../../backend";
import {
  useGenerateConfirmations,
  useOrderConfirmations,
  useParticipantSummary,
  useRemovedItems,
} from "../../hooks/useAdminSummaries";
import {
  useAllOrderItems,
  useOrderSummaries,
  useRemoveOrderItemByAdmin,
} from "../../hooks/useOrderItems";
import { useOrder } from "../../hooks/useOrders";
import { useProductsList } from "../../hooks/useProducts";
import { useSuppliersList } from "../../hooks/useSuppliers";
import {
  computePackagesToOrder,
  computeUnitsMissing,
  formatCurrency,
  unitMeasureLabel,
} from "../../lib/utils";
import type { OrderSummary } from "../../types";

// ─── Tab types ────────────────────────────────────────────────────────────────

type Tab =
  | "by-product"
  | "by-participant"
  | "package-check"
  | "audit"
  | "confirmations";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "by-product", label: "By Product", icon: <Package size={14} /> },
  { id: "by-participant", label: "By Participant", icon: <Users size={14} /> },
  {
    id: "package-check",
    label: "Package Check",
    icon: <ClipboardCheck size={14} />,
  },
  { id: "audit", label: "Audit Trail", icon: <History size={14} /> },
  { id: "confirmations", label: "Confirmations", icon: <FileText size={14} /> },
];

// ─── Main page ────────────────────────────────────────────────────────────────

export function AdminOrderSummaryPage() {
  const { orderId: orderIdStr } = useParams({
    from: "/admin/orders/$orderId/summary",
  });
  const orderId = BigInt(orderIdStr);
  const [activeTab, setActiveTab] = useState<Tab>("by-product");

  const { data: order, isLoading: orderLoading } = useOrder(orderId);
  const { data: suppliers } = useSuppliersList();

  const supplierName = (id: bigint) =>
    suppliers?.find((s) => s.id === id)?.name ?? `Supplier #${id}`;

  if (orderLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Skeleton className="h-10 w-72 rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center">
        <p className="text-muted-foreground">Order not found.</p>
        <Link to="/admin/orders">
          <Button variant="outline" className="mt-4">
            <ArrowLeft size={14} className="mr-1" /> Back to Orders
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* ── Page header ────────────────────────────────────────────────────────── */}
      <div className="space-y-1">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
          data-ocid="back-to-orders-link"
        >
          <ArrowLeft size={14} />
          Back to Orders
        </Link>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-xl font-display font-semibold text-foreground">
              {order.description}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {supplierName(order.supplierId)} ·{" "}
              <span
                className={
                  order.closed
                    ? "text-muted-foreground"
                    : "text-emerald-600 dark:text-emerald-400"
                }
              >
                {order.closed ? "Closed" : "Open"}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* ── Tab navigation ──────────────────────────────────────────────────────── */}
      <div className="overflow-x-auto -mx-4 sm:-mx-6 px-4 sm:px-6">
        <div className="flex gap-1 min-w-max border-b border-border pb-0">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              data-ocid={`tab-${tab.id}`}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-t-md transition-colors duration-200 border-b-2 -mb-px whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-primary text-primary bg-primary/5"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/30"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab content ─────────────────────────────────────────────────────────── */}
      <div>
        {activeTab === "by-product" && <ByProductTab orderId={orderId} />}
        {activeTab === "by-participant" && (
          <ByParticipantTab orderId={orderId} />
        )}
        {activeTab === "package-check" && <PackageCheckTab orderId={orderId} />}
        {activeTab === "audit" && <AuditTrailTab orderId={orderId} />}
        {activeTab === "confirmations" && (
          <ConfirmationsTab orderId={orderId} orderClosed={order.closed} />
        )}
      </div>
    </div>
  );
}

// ─── Tab 1 — By Product ───────────────────────────────────────────────────────

function ByProductTab({ orderId }: { orderId: bigint }) {
  const { data: summaries, isLoading } = useOrderSummaries(orderId);
  const { data: products } = useProductsList(undefined);

  const productMap = new Map<
    string,
    {
      name: string;
      articleNumber: string;
      unitsPerPackage: bigint;
      unitSplittable: boolean;
      unitVolumeWeight: number;
      unitMeasure: string;
    }
  >(
    (products ?? []).map((p) => [
      p.id.toString(),
      {
        name: p.name,
        articleNumber: p.article_number,
        unitsPerPackage: p.units_per_package,
        unitSplittable: p.unit_splittable,
        unitVolumeWeight: p.unit_volume_weight,
        unitMeasure: p.unit_measure,
      },
    ]),
  );

  if (isLoading) return <TableSkeleton rows={5} cols={8} />;

  const sorted = [...(summaries ?? [])].sort((a, b) => {
    const nameA = productMap.get(a.productId.toString())?.name ?? "";
    const nameB = productMap.get(b.productId.toString())?.name ?? "";
    return nameA.localeCompare(nameB);
  });

  const totalExcl = sorted.reduce((s, r) => s + r.lineTotalExclTax, 0);
  const totalIncl = sorted.reduce((s, r) => s + r.lineTotalInclTax, 0);

  if (!sorted.length) {
    return (
      <EmptyTab message="No product summaries yet. Items will appear here once participants add products to this order." />
    );
  }

  return (
    <div data-ocid="by-product-table">
      {/* ── Mobile card stack ────────────────────────────────────────────────── */}
      <div className="md:hidden space-y-3">
        {sorted.map((row) => {
          const prod = productMap.get(row.productId.toString());
          // For splittable products, recompute from totalUnitsOrdered (native measure)
          const displayPackages = prod
            ? computePackagesToOrder(row.totalUnitsOrdered, {
                unit_splittable: prod.unitSplittable,
                unit_volume_weight: prod.unitVolumeWeight,
                unit_measure: prod.unitMeasure,
                price_per_unit_incl_tax: 0,
                units_per_package: prod.unitsPerPackage,
              })
            : Number(row.packagesToOrder);
          const displayMissing = prod
            ? computeUnitsMissing(row.totalUnitsOrdered, {
                unit_splittable: prod.unitSplittable,
                unit_volume_weight: prod.unitVolumeWeight,
                unit_measure: prod.unitMeasure,
                price_per_unit_incl_tax: 0,
                units_per_package: prod.unitsPerPackage,
              })
            : row.unitsMissingForFullPackage;
          const isComplete = displayMissing === 0 && row.totalUnitsOrdered > 0;
          return (
            <div
              key={row.productId.toString()}
              className="bg-card border border-border rounded-lg p-4 space-y-3"
              data-ocid="product-summary-card"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground text-sm leading-snug">
                    {prod?.name ?? `Product #${row.productId}`}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {prod?.articleNumber ?? "—"}
                  </p>
                </div>
                <PackageStatusBadge complete={isComplete} />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs border-t border-border pt-3">
                <div>
                  <p className="text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">
                    {prod?.unitSplittable
                      ? `${unitMeasureLabel(prod.unitMeasure)} ordered`
                      : "Units ordered"}
                  </p>
                  <p className="font-mono text-foreground">
                    {prod?.unitSplittable
                      ? `${row.totalUnitsOrdered} ${unitMeasureLabel(prod.unitMeasure)}`
                      : row.totalUnitsOrdered}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">
                    Units/Pkg
                  </p>
                  <p className="font-mono text-foreground">
                    {prod?.unitsPerPackage?.toString() ?? "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">
                    Missing
                  </p>
                  <p
                    className={`font-mono font-semibold ${displayMissing > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"}`}
                  >
                    {displayMissing > 0
                      ? prod?.unitSplittable
                        ? `${displayMissing} ${unitMeasureLabel(prod.unitMeasure)}`
                        : displayMissing
                      : "0"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">
                    Pkgs to order
                  </p>
                  <p className="font-mono text-foreground">{displayPackages}</p>
                </div>
                <div>
                  <p className="text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">
                    Total excl.
                  </p>
                  <p className="font-mono text-foreground">
                    {formatCurrency(row.lineTotalExclTax)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-semibold uppercase tracking-wider mb-0.5">
                    Total incl.
                  </p>
                  <p className="font-mono font-semibold text-foreground">
                    {formatCurrency(row.lineTotalInclTax)}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
        {/* Mobile totals */}
        <div className="bg-muted/30 border border-border rounded-lg px-4 py-3 flex justify-between items-center">
          <span className="text-sm font-semibold text-foreground">Totals</span>
          <div className="text-right space-y-0.5">
            <p className="text-xs text-muted-foreground font-mono">
              {formatCurrency(totalExcl)} excl.
            </p>
            <p className="text-sm font-semibold font-mono text-foreground">
              {formatCurrency(totalIncl)} incl.
            </p>
          </div>
        </div>
      </div>

      {/* ── Desktop table ─────────────────────────────────────────────────────── */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[760px]">
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              {[
                "Product",
                "Article #",
                "Units Ordered",
                "Units/Pkg",
                "Missing",
                "Pkgs to Order",
                "Total excl.",
                "Total incl.",
                "Status",
              ].map((h) => (
                <th
                  key={h}
                  className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {sorted.map((row) => {
              const prod = productMap.get(row.productId.toString());
              // Recompute for splittable products using native-measure totalUnitsOrdered
              const displayPackages = prod
                ? computePackagesToOrder(row.totalUnitsOrdered, {
                    unit_splittable: prod.unitSplittable,
                    unit_volume_weight: prod.unitVolumeWeight,
                    unit_measure: prod.unitMeasure,
                    price_per_unit_incl_tax: 0,
                    units_per_package: prod.unitsPerPackage,
                  })
                : Number(row.packagesToOrder);
              const displayMissing = prod
                ? computeUnitsMissing(row.totalUnitsOrdered, {
                    unit_splittable: prod.unitSplittable,
                    unit_volume_weight: prod.unitVolumeWeight,
                    unit_measure: prod.unitMeasure,
                    price_per_unit_incl_tax: 0,
                    units_per_package: prod.unitsPerPackage,
                  })
                : row.unitsMissingForFullPackage;
              const isComplete =
                displayMissing === 0 && row.totalUnitsOrdered > 0;
              return (
                <tr
                  key={row.productId.toString()}
                  data-ocid="product-summary-row"
                >
                  <td className="px-3 py-3 text-sm font-medium text-foreground">
                    {prod?.name ?? `Product #${row.productId}`}
                  </td>
                  <td className="px-3 py-3 text-xs text-muted-foreground font-mono">
                    {prod?.articleNumber ?? "—"}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono">
                    {prod?.unitSplittable
                      ? `${row.totalUnitsOrdered} ${unitMeasureLabel(prod.unitMeasure)}`
                      : row.totalUnitsOrdered}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono">
                    {prod?.unitsPerPackage?.toString() ?? "—"}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono">
                    {displayMissing > 0 ? (
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">
                        {prod?.unitSplittable
                          ? `${displayMissing} ${unitMeasureLabel(prod.unitMeasure)}`
                          : displayMissing}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono">
                    {displayPackages}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono whitespace-nowrap">
                    {formatCurrency(row.lineTotalExclTax)}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono whitespace-nowrap">
                    {formatCurrency(row.lineTotalInclTax)}
                  </td>
                  <td className="px-3 py-3">
                    <PackageStatusBadge complete={isComplete} />
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-border bg-muted/20">
            <tr>
              <td
                colSpan={6}
                className="px-3 py-3 text-sm font-semibold text-foreground"
              >
                Totals
              </td>
              <td className="px-3 py-3 text-sm font-semibold text-right font-mono whitespace-nowrap">
                {formatCurrency(totalExcl)}
              </td>
              <td className="px-3 py-3 text-sm font-semibold text-right font-mono whitespace-nowrap">
                {formatCurrency(totalIncl)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

// ─── Tab 2 — By Participant ───────────────────────────────────────────────────

function ByParticipantTab({ orderId }: { orderId: bigint }) {
  const { data: participants, isLoading } = useParticipantSummary(orderId);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  if (isLoading) return <TableSkeleton rows={4} cols={5} />;
  if (!participants?.length) {
    return (
      <EmptyTab message="No participant data yet. Data will appear once participants place orders." />
    );
  }

  const totalSubtotal = participants.reduce(
    (s, p) => s + (p.totalDue - p.shippingShare),
    0,
  );
  const totalShipping = participants.reduce((s, p) => s + p.shippingShare, 0);
  const totalDue = participants.reduce((s, p) => s + p.totalDue, 0);

  return (
    <div className="space-y-2" data-ocid="by-participant-table">
      {/* ── Mobile card stack ────────────────────────────────────────────────── */}
      <div className="md:hidden space-y-3">
        {participants.map((p) => {
          const uid = p.userId.toString();
          const isOpen = expanded.has(uid);
          const subtotal = p.totalDue - p.shippingShare;
          return (
            <div
              key={uid}
              className="bg-card border border-border rounded-lg overflow-hidden"
              data-ocid="participant-card"
            >
              <button
                type="button"
                className="w-full text-left p-4 hover:bg-muted/20 active:bg-muted/30 transition-colors duration-200"
                onClick={() => toggle(uid)}
                aria-expanded={isOpen}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isOpen ? (
                      <ChevronDown
                        size={14}
                        className="shrink-0 text-muted-foreground"
                      />
                    ) : (
                      <ChevronRight
                        size={14}
                        className="shrink-0 text-muted-foreground"
                      />
                    )}
                    <span className="font-semibold text-foreground text-sm truncate">
                      {p.userName}
                    </span>
                  </div>
                  <span className="font-semibold font-mono text-sm text-foreground shrink-0">
                    {formatCurrency(p.totalDue)}
                  </span>
                </div>
                <div className="mt-2 ml-6 grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div>
                    <span className="uppercase tracking-wider font-semibold block">
                      Items
                    </span>
                    <span className="font-mono text-foreground">
                      {p.items.length}
                    </span>
                  </div>
                  <div>
                    <span className="uppercase tracking-wider font-semibold block">
                      Subtotal
                    </span>
                    <span className="font-mono text-foreground">
                      {formatCurrency(subtotal)}
                    </span>
                  </div>
                  <div>
                    <span className="uppercase tracking-wider font-semibold block">
                      Shipping
                    </span>
                    <span className="font-mono">
                      {formatCurrency(p.shippingShare)}
                    </span>
                  </div>
                </div>
              </button>
              {isOpen && (
                <div className="border-t border-border bg-muted/10 px-4 pb-3 pt-2">
                  <div className="space-y-1">
                    {p.items.map((item) => (
                      <div
                        key={`${uid}-item-${item.productName}-${item.quantity}`}
                        className="flex items-center justify-between gap-2 py-1.5 border-b border-border/50 last:border-0"
                      >
                        <span className="text-sm text-foreground truncate flex-1">
                          {item.productName}
                        </span>
                        <span className="text-xs font-mono text-muted-foreground shrink-0">
                          ×{item.quantity}
                        </span>
                        <span className="text-sm font-mono text-foreground shrink-0">
                          {formatCurrency(item.lineTotalInclTax)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {/* Mobile totals */}
        <div className="bg-muted/30 border border-border rounded-lg px-4 py-3 flex justify-between items-center">
          <span className="text-sm font-semibold text-foreground">Totals</span>
          <div className="text-right space-y-0.5">
            <p className="text-xs text-muted-foreground font-mono">
              {formatCurrency(totalSubtotal)} subtotal ·{" "}
              {formatCurrency(totalShipping)} shipping
            </p>
            <p className="text-sm font-semibold font-mono text-foreground">
              {formatCurrency(totalDue)} total
            </p>
          </div>
        </div>
      </div>

      {/* ── Desktop table ─────────────────────────────────────────────────────── */}
      <div className="hidden md:block overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[520px]">
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              <th className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider w-8" />
              <th className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Participant
              </th>
              <th className="px-3 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Items
              </th>
              <th className="px-3 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Subtotal
              </th>
              <th className="px-3 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Shipping Share
              </th>
              <th className="px-3 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Due
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {participants.map((p) => {
              const uid = p.userId.toString();
              const isOpen = expanded.has(uid);
              const subtotal = p.totalDue - p.shippingShare;
              return (
                <>
                  <tr
                    key={uid}
                    className="cursor-pointer hover:bg-muted/20 transition-colors duration-150"
                    onClick={() => toggle(uid)}
                    onKeyDown={(e) => e.key === "Enter" && toggle(uid)}
                    data-ocid="participant-row"
                  >
                    <td className="px-3 py-3 text-muted-foreground">
                      {isOpen ? (
                        <ChevronDown size={14} />
                      ) : (
                        <ChevronRight size={14} />
                      )}
                    </td>
                    <td className="px-3 py-3 text-sm font-medium text-foreground">
                      {p.userName}
                    </td>
                    <td className="px-3 py-3 text-sm text-right text-muted-foreground font-mono">
                      {p.items.length}
                    </td>
                    <td className="px-3 py-3 text-sm text-right font-mono whitespace-nowrap">
                      {formatCurrency(subtotal)}
                    </td>
                    <td className="px-3 py-3 text-sm text-right font-mono whitespace-nowrap text-muted-foreground">
                      {formatCurrency(p.shippingShare)}
                    </td>
                    <td className="px-3 py-3 text-sm text-right font-semibold font-mono whitespace-nowrap">
                      {formatCurrency(p.totalDue)}
                    </td>
                  </tr>
                  {isOpen && (
                    <tr key={`${uid}-expanded`}>
                      <td />
                      <td colSpan={5} className="px-3 pb-3">
                        <div className="rounded-md border border-border bg-muted/10 overflow-hidden">
                          <table className="w-full">
                            <thead className="bg-muted/30 border-b border-border">
                              <tr>
                                <th className="px-3 py-2 text-left text-xs text-muted-foreground font-semibold">
                                  Product
                                </th>
                                <th className="px-3 py-2 text-right text-xs text-muted-foreground font-semibold">
                                  Qty
                                </th>
                                <th className="px-3 py-2 text-right text-xs text-muted-foreground font-semibold">
                                  Line Total
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {p.items.map((item) => (
                                <tr
                                  key={`${uid}-item-${item.productName}-${item.quantity}`}
                                >
                                  <td className="px-3 py-2 text-sm text-foreground">
                                    {item.productName}
                                  </td>
                                  <td className="px-3 py-2 text-sm text-right font-mono">
                                    {item.quantity}
                                  </td>
                                  <td className="px-3 py-2 text-sm text-right font-mono whitespace-nowrap">
                                    {formatCurrency(item.lineTotalInclTax)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
          <tfoot className="border-t-2 border-border bg-muted/20">
            <tr>
              <td
                colSpan={3}
                className="px-3 py-3 text-sm font-semibold text-foreground"
              >
                Totals
              </td>
              <td className="px-3 py-3 text-sm font-semibold text-right font-mono whitespace-nowrap">
                {formatCurrency(totalSubtotal)}
              </td>
              <td className="px-3 py-3 text-sm font-semibold text-right font-mono whitespace-nowrap text-muted-foreground">
                {formatCurrency(totalShipping)}
              </td>
              <td className="px-3 py-3 text-sm font-semibold text-right font-mono whitespace-nowrap">
                {formatCurrency(totalDue)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

// ─── Tab 3 — Package Check ────────────────────────────────────────────────────

type RemoveProductModal =
  | { open: false }
  | { open: true; productId: bigint; productName: string; itemIds: bigint[] };

function PackageCheckTab({ orderId }: { orderId: bigint }) {
  const { data: summaries, isLoading: summariesLoading } =
    useOrderSummaries(orderId);
  const { data: allItems, isLoading: itemsLoading } = useAllOrderItems(orderId);
  const { data: products } = useProductsList(undefined);
  const removeItem = useRemoveOrderItemByAdmin();

  const [modal, setModal] = useState<RemoveProductModal>({ open: false });
  const [reason, setReason] = useState("");

  const productMap = new Map<
    string,
    {
      name: string;
      unitsPerPackage: bigint;
      unitSplittable: boolean;
      unitVolumeWeight: number;
      unitMeasure: string;
    }
  >(
    (products ?? []).map((p) => [
      p.id.toString(),
      {
        name: p.name,
        unitsPerPackage: p.units_per_package,
        unitSplittable: p.unit_splittable,
        unitVolumeWeight: p.unit_volume_weight,
        unitMeasure: p.unit_measure,
      },
    ]),
  );

  if (summariesLoading || itemsLoading)
    return <TableSkeleton rows={3} cols={6} />;

  const incomplete = (summaries ?? []).filter((s) => {
    const prod = productMap.get(s.productId.toString());
    if (!prod || s.totalUnitsOrdered <= 0) return false;
    const missing = computeUnitsMissing(s.totalUnitsOrdered, {
      unit_splittable: prod.unitSplittable,
      unit_volume_weight: prod.unitVolumeWeight,
      unit_measure: prod.unitMeasure,
      price_per_unit_incl_tax: 0,
      units_per_package: prod.unitsPerPackage,
    });
    return missing > 0;
  });

  if (!incomplete.length) {
    return (
      <div
        className="flex flex-col items-center gap-3 py-16 text-center"
        data-ocid="package-check-complete"
      >
        <CheckCircle2 size={40} className="text-emerald-500" />
        <p className="font-semibold text-foreground">
          All product lines are complete.
        </p>
        <p className="text-sm text-muted-foreground">
          Order is ready to place with supplier.
        </p>
      </div>
    );
  }

  const handleRemoveProduct = async () => {
    if (!modal.open) return;
    try {
      await Promise.all(
        modal.itemIds.map((id) =>
          removeItem.mutateAsync({
            id,
            reason: reason || "Incomplete package",
            orderId,
          }),
        ),
      );
      toast.success(`Removed all items for ${modal.productName}`);
      setModal({ open: false });
      setReason("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to remove items",
      );
    }
  };

  const openRemoveModal = (summary: OrderSummary) => {
    const itemIds = (allItems ?? [])
      .filter(
        (item) =>
          item.productId === summary.productId &&
          item.status === OrderItemStatus.active,
      )
      .map((item) => item.id);
    const prod = productMap.get(summary.productId.toString());
    setModal({
      open: true,
      productId: summary.productId,
      productName: prod?.name ?? `Product #${summary.productId}`,
      itemIds,
    });
  };

  return (
    <>
      <div
        className="flex items-center gap-2 px-4 py-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-sm mb-4"
        data-ocid="package-incomplete-banner"
      >
        <AlertTriangle size={16} className="shrink-0" />
        <span>
          <strong>{incomplete.length}</strong> product line
          {incomplete.length !== 1 ? "s" : ""} have incomplete packages
        </span>
      </div>

      <div
        className="overflow-x-auto rounded-lg border border-border"
        data-ocid="package-check-table"
      >
        <table className="w-full min-w-[580px]">
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              {[
                "Product",
                "Units Ordered",
                "Units/Pkg",
                "Units Needed",
                "Active Orderers",
                "",
              ].map((h) => (
                <th
                  key={h}
                  className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {incomplete.map((row) => {
              const prod = productMap.get(row.productId.toString());
              const prodLike = prod
                ? {
                    unit_splittable: prod.unitSplittable,
                    unit_volume_weight: prod.unitVolumeWeight,
                    unit_measure: prod.unitMeasure,
                    price_per_unit_incl_tax: 0,
                    units_per_package: prod.unitsPerPackage,
                  }
                : null;
              const displayMissing = prodLike
                ? computeUnitsMissing(row.totalUnitsOrdered, prodLike)
                : row.unitsMissingForFullPackage;
              return (
                <tr
                  key={row.productId.toString()}
                  data-ocid="incomplete-product-row"
                >
                  <td className="px-3 py-3 text-sm font-medium text-foreground">
                    {prod?.name ?? `Product #${row.productId}`}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono">
                    {prod?.unitSplittable
                      ? `${row.totalUnitsOrdered} ${unitMeasureLabel(prod.unitMeasure)}`
                      : row.totalUnitsOrdered}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono">
                    {prod?.unitsPerPackage?.toString() ?? "—"}
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono">
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      {prod?.unitSplittable
                        ? `${displayMissing} ${unitMeasureLabel(prod.unitMeasure)}`
                        : displayMissing}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-sm text-right font-mono text-muted-foreground">
                    {row.activeOrderersCount.toString()}
                  </td>
                  <td className="px-3 py-3 text-right">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => openRemoveModal(row)}
                      data-ocid="remove-product-line-btn"
                      className="text-xs"
                    >
                      Remove from Order
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Remove product line modal ───────────────────────────────────────── */}
      <Dialog
        open={modal.open}
        onOpenChange={(open) => {
          if (!open) {
            setModal({ open: false });
            setReason("");
          }
        }}
      >
        <DialogContent
          className="sm:max-w-sm"
          data-ocid="remove-product-line-dialog"
        >
          <DialogHeader>
            <DialogTitle>Remove from order</DialogTitle>
            <DialogDescription>
              Remove all active items for{" "}
              <strong>{modal.open ? modal.productName : ""}</strong>? This keeps
              audit history but excludes these items from totals.
            </DialogDescription>
          </DialogHeader>
          <div className="form-group">
            <Label htmlFor="rm-reason" className="form-label">
              Reason <span className="text-destructive">*</span>
            </Label>
            <Input
              id="rm-reason"
              data-ocid="remove-product-reason-input"
              placeholder="e.g. Incomplete package, minimum not reached"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="form-input"
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setModal({ open: false });
                setReason("");
              }}
              disabled={removeItem.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRemoveProduct}
              disabled={removeItem.isPending || !reason.trim()}
              data-ocid="remove-product-confirm-btn"
            >
              {removeItem.isPending ? "Removing…" : "Remove all items"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ─── Tab 4 — Audit Trail ──────────────────────────────────────────────────────

function AuditTrailTab({ orderId }: { orderId: bigint }) {
  const { data: items, isLoading } = useRemovedItems(orderId);

  if (isLoading) return <TableSkeleton rows={3} cols={6} />;
  if (!items?.length) {
    return <EmptyTab message="No items have been removed from this order." />;
  }

  const sorted = [...items].sort((a, b) => {
    const aAt = a.removedAt ?? BigInt(0);
    const bAt = b.removedAt ?? BigInt(0);
    return bAt > aAt ? 1 : bAt < aAt ? -1 : 0;
  });

  return (
    <div
      className="overflow-x-auto rounded-lg border border-border"
      data-ocid="audit-trail-table"
    >
      <table className="w-full min-w-[600px]">
        <thead className="bg-muted/40 border-b border-border">
          <tr>
            {[
              "Product",
              "Ordered By",
              "Quantity",
              "Removal Reason",
              "Removed By",
              "Removed At",
            ].map((h) => (
              <th
                key={h}
                className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {sorted.map((item) => (
            <tr
              key={item.orderItemId.toString()}
              className="opacity-75"
              data-ocid="audit-row"
            >
              <td className="px-3 py-3 text-sm text-foreground font-medium">
                <span className="line-through text-muted-foreground">
                  {item.productName}
                </span>
              </td>
              <td className="px-3 py-3 text-sm text-muted-foreground">
                {item.userName}
              </td>
              <td className="px-3 py-3 text-sm font-mono text-right">
                {item.quantity}
              </td>
              <td className="px-3 py-3 text-sm text-muted-foreground italic max-w-[180px]">
                {item.removedReason ?? "—"}
              </td>
              <td className="px-3 py-3 text-sm text-muted-foreground">
                {item.removedByUserName ?? "—"}
              </td>
              <td className="px-3 py-3 text-xs text-muted-foreground whitespace-nowrap">
                {item.removedAt ? formatBigIntDate(item.removedAt) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Tab 5 — Confirmations ────────────────────────────────────────────────────

function ConfirmationsTab({
  orderId,
  orderClosed,
}: {
  orderId: bigint;
  orderClosed: boolean;
}) {
  const { data: confirmations, isLoading } = useOrderConfirmations(orderId);
  const { data: participants } = useParticipantSummary(orderId);
  const generateMutation = useGenerateConfirmations();

  // Build userId → userName lookup from participant summary
  const userNameMap = new Map<string, string>(
    (participants ?? []).map((p) => [p.userId.toString(), p.userName]),
  );

  const handleGenerate = async () => {
    try {
      const count = await generateMutation.mutateAsync(orderId);
      toast.success(
        `Generated ${count} confirmation${count !== BigInt(1) ? "s" : ""}`,
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate confirmations",
      );
    }
  };

  if (!orderClosed) {
    return (
      <div
        className="flex flex-col items-center gap-3 py-16 text-center"
        data-ocid="confirmations-order-open"
      >
        <FileText size={36} className="text-muted-foreground" />
        <p className="font-medium text-foreground">Order is still open</p>
        <p className="text-sm text-muted-foreground max-w-xs">
          Confirmations will be generated automatically when you close this
          order.
        </p>
      </div>
    );
  }

  if (isLoading) return <TableSkeleton rows={4} cols={3} />;

  return (
    <div className="space-y-4" data-ocid="confirmations-section">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">
          {confirmations?.length
            ? `${confirmations.length} confirmation${confirmations.length !== 1 ? "s" : ""} generated`
            : "No confirmations yet"}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={handleGenerate}
          disabled={generateMutation.isPending}
          data-ocid="regenerate-confirmations-btn"
        >
          <RefreshCw
            size={13}
            className={`mr-1 ${generateMutation.isPending ? "animate-spin" : ""}`}
          />
          {generateMutation.isPending
            ? "Generating…"
            : "Regenerate All Confirmations"}
        </Button>
      </div>

      {!confirmations?.length ? (
        <EmptyTab message="No confirmations have been generated yet. Click 'Regenerate All Confirmations' to create them." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[380px]">
            <thead className="bg-muted/40 border-b border-border">
              <tr>
                <th className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Participant
                </th>
                <th className="px-3 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Confirmation
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {confirmations.map((conf) => {
                const uid = conf.userId.toString();
                const participantName =
                  userNameMap.get(uid) ?? truncatePrincipal(uid);
                return (
                  <tr key={conf.id.toString()} data-ocid="confirmation-row">
                    <td className="px-3 py-3 text-sm text-foreground font-medium">
                      {participantName}
                    </td>
                    <td className="px-3 py-3 text-sm text-muted-foreground">
                      <details className="cursor-pointer">
                        <summary className="text-primary hover:underline text-sm select-none">
                          View confirmation
                        </summary>
                        <pre className="mt-2 text-xs text-foreground whitespace-pre-wrap bg-muted/30 rounded p-3 font-mono leading-relaxed max-w-lg">
                          {conf.confirmationText}
                        </pre>
                      </details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ─── Shared helpers & sub-components ─────────────────────────────────────────

function PackageStatusBadge({ complete }: { complete: boolean }) {
  return complete ? (
    <Badge
      variant="outline"
      className="border-emerald-400 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 gap-1"
    >
      <CheckCircle2 size={11} />
      Complete
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="border-amber-400 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 gap-1"
    >
      <XCircle size={11} />
      Incomplete
    </Badge>
  );
}

function EmptyTab({ message }: { message: string }) {
  return (
    <div
      className="text-center py-14 border border-dashed border-border rounded-lg text-muted-foreground text-sm"
      data-ocid="tab-empty-state"
    >
      {message}
    </div>
  );
}

function TableSkeleton({ rows, cols }: { rows: number; cols: number }) {
  return (
    <div className="space-y-2">
      <Skeleton className="h-10 w-full rounded-lg" />
      {Array.from({ length: rows }, (_, i) => `sk-row-${i}`).map((k) => (
        <Skeleton
          key={k}
          className={`h-12 w-full rounded-none ${cols > 4 ? "min-w-[600px]" : ""}`}
        />
      ))}
    </div>
  );
}

function truncatePrincipal(p: string): string {
  if (p.length <= 16) return p;
  return `${p.slice(0, 7)}…${p.slice(-5)}`;
}

function formatBigIntDate(ns: bigint): string {
  try {
    const ms = Number(ns / BigInt(1_000_000));
    return new Date(ms).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}
