import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useParams } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  ListOrdered,
  LockKeyholeIcon,
  Package,
  Search,
  UnlockKeyhole,
} from "lucide-react";
import { useMemo, useState } from "react";
import { OrderItemStatus } from "../../backend";
import { OrderProductCard } from "../../components/catalog/OrderProductCard";
import { useMyOrderItems, useOrderSummaries } from "../../hooks/useOrderItems";
import { useOrder } from "../../hooks/useOrders";
import { useProductsList } from "../../hooks/useProducts";

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function ProductSkeleton() {
  return (
    <div className="catalog-card overflow-hidden">
      <Skeleton className="h-36 w-full rounded-none" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16" />
        </div>
        <Skeleton className="h-3 w-full" />
        <div className="pt-3 border-t border-border space-y-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-2.5 w-full rounded-full" />
          <Skeleton className="h-3 w-32" />
        </div>
        <Skeleton className="h-8 w-full rounded-md mt-2" />
      </div>
    </div>
  );
}

// ─── Empty / Error states ─────────────────────────────────────────────────────

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div
      className="col-span-full flex flex-col items-center justify-center py-20 text-center"
      data-ocid="order-catalog-empty"
    >
      <Package size={48} className="text-muted-foreground/30 mb-4" />
      <h3 className="text-base font-semibold text-foreground mb-1">
        {filtered ? "No products match your search" : "No products available"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs">
        {filtered
          ? "Try adjusting your filters or search terms."
          : "The supplier has no available products for this order yet."}
      </p>
    </div>
  );
}

function ErrorState() {
  return (
    <div
      className="col-span-full flex flex-col items-center justify-center py-20 text-center"
      data-ocid="order-catalog-error"
    >
      <AlertCircle size={40} className="text-destructive/60 mb-3" />
      <h3 className="text-base font-semibold text-foreground mb-1">
        Failed to load catalog
      </h3>
      <p className="text-sm text-muted-foreground">
        Something went wrong. Please refresh and try again.
      </p>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function OrderCatalogPage() {
  // Route param
  const { orderId: orderIdStr } = useParams({ strict: false }) as {
    orderId: string;
  };
  const orderId = useMemo(() => {
    try {
      return BigInt(orderIdStr ?? "0");
    } catch {
      return BigInt(0);
    }
  }, [orderIdStr]);

  // Data
  const { data: order, isLoading: orderLoading } = useOrder(orderId);
  const supplierId = order?.supplierId;

  const {
    data: products,
    isLoading: productsLoading,
    isError: productsError,
  } = useProductsList(supplierId);

  const { data: summaries, isLoading: summariesLoading } =
    useOrderSummaries(orderId);
  const { data: myItems, isLoading: myItemsLoading } = useMyOrderItems(orderId);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");

  const isLoading =
    orderLoading || productsLoading || summariesLoading || myItemsLoading;

  // Maps for fast lookup
  const summaryMap = useMemo(() => {
    const map = new Map<string, import("../../types").OrderSummary>();
    for (const s of summaries ?? []) map.set(s.productId.toString(), s);
    return map;
  }, [summaries]);

  const myItemMap = useMemo(() => {
    const map = new Map<string, import("../../types").OrderItem>();
    for (const item of myItems ?? []) {
      // Only show active items
      if (item.status === OrderItemStatus.active) {
        map.set(item.productId.toString(), item);
      }
    }
    return map;
  }, [myItems]);

  // Available products (exclude unavailable)
  const availableProducts = useMemo(
    () => (products ?? []).filter((p) => !p.unavailable),
    [products],
  );

  // Unique product groups
  const productGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const p of availableProducts) groups.add(p.product_group);
    return Array.from(groups).sort();
  }, [availableProducts]);

  // Filtered
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableProducts.filter((p) => {
      if (selectedGroup !== "all" && p.product_group !== selectedGroup)
        return false;
      if (q) {
        const haystack = [p.name, p.brand ?? "", p.article_number]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [availableProducts, selectedGroup, search]);

  const isFiltered = search.trim().length > 0 || selectedGroup !== "all";

  const myActiveItemCount = useMemo(() => myItemMap.size, [myItemMap]);

  return (
    <div className="min-h-screen bg-background">
      {/* Sticky header */}
      <div className="bg-card border-b border-border sticky top-0 z-10 shadow-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-3">
          {/* Top row: back link + my share shortcut */}
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/orders"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors duration-200"
              data-ocid="back-to-orders"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Back to orders</span>
              <span className="sm:hidden">Back</span>
            </Link>

            <Link
              to="/orders/$orderId/share"
              params={{ orderId: orderIdStr }}
              className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              data-ocid="my-share-link"
            >
              <ListOrdered size={15} />
              My share
              {myActiveItemCount > 0 && (
                <span className="bg-primary text-primary-foreground text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
                  {myActiveItemCount}
                </span>
              )}
            </Link>
          </div>

          {/* Order info */}
          {orderLoading ? (
            <div className="space-y-1">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
          ) : order ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg font-display font-semibold text-foreground leading-tight truncate">
                    {order.description}
                  </h1>
                  {order.closed ? (
                    <span className="badge-status-destructive flex items-center gap-1 text-[10px]">
                      <LockKeyholeIcon size={10} />
                      Closed
                    </span>
                  ) : (
                    <span className="badge-status-primary flex items-center gap-1 text-[10px]">
                      <UnlockKeyhole size={10} />
                      Open
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <CalendarDays size={11} />
                  Closes {order.closingDate}
                </p>
              </div>
            </div>
          ) : null}

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <Input
                type="search"
                placeholder="Search by name, brand, or article…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
                data-ocid="order-catalog-search"
              />
            </div>

            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="form-input h-9 text-sm w-full sm:w-44 py-0"
              data-ocid="order-catalog-filter-group"
              disabled={productGroups.length === 0}
            >
              <option value="all">All categories</option>
              {productGroups.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Product count sub-label */}
          {!isLoading && (
            <p className="text-xs text-muted-foreground">
              {filteredProducts.length} product
              {filteredProducts.length !== 1 ? "s" : ""}
              {isFiltered ? " matching filters" : " available"}
              {order?.closed && (
                <span className="ml-2 text-destructive font-medium">
                  · Order is closed — viewing only
                </span>
              )}
            </p>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {productsError ? (
          <div className="grid-catalog">
            <ErrorState />
          </div>
        ) : (
          <div className="grid-catalog">
            {isLoading ? (
              Array.from({ length: 6 }, (_, i) => `skeleton-${i}`).map(
                (key) => <ProductSkeleton key={key} />,
              )
            ) : filteredProducts.length === 0 ? (
              <EmptyState filtered={isFiltered} />
            ) : (
              filteredProducts.map((product) => (
                <OrderProductCard
                  key={product.id.toString()}
                  product={product}
                  summary={summaryMap.get(product.id.toString())}
                  myItem={myItemMap.get(product.id.toString())}
                  orderId={orderId}
                  orderClosed={order?.closed ?? false}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* Bottom CTA: my share (mobile sticky) */}
      {myActiveItemCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-20 bg-card border-t border-border px-4 py-3 sm:hidden shadow-elevated">
          <Button asChild className="w-full" data-ocid="my-share-sticky-cta">
            <Link to="/orders/$orderId/share" params={{ orderId: orderIdStr }}>
              View my share ({myActiveItemCount} item
              {myActiveItemCount !== 1 ? "s" : ""})
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
