import { Link } from "@tanstack/react-router";
import { CalendarDays, Package, ShoppingBag, ShoppingCart } from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { useOpenOrdersList } from "../../hooks/useOrders";
import { useSuppliersList } from "../../hooks/useSuppliers";
import type { Order } from "../../types";

function formatClosingDate(dateStr: string): string {
  const d = new Date(dateStr);
  return `Closes ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
}

function OrderCard({
  order,
  supplierName,
}: {
  order: Order;
  supplierName: string;
}) {
  const orderIdStr = order.id.toString();
  return (
    <Card
      className="catalog-card catalog-card-hover"
      data-ocid={`order-card-${order.id}`}
    >
      <CardContent className="p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-display font-semibold text-foreground text-base leading-snug break-words">
              {order.description}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 truncate">
              {supplierName}
            </p>
          </div>
          <Badge
            className="badge-status-primary shrink-0"
            data-ocid="order-status-open"
          >
            Open
          </Badge>
        </div>

        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays size={14} className="shrink-0" />
          <span>{formatClosingDate(order.closingDate)}</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <Button
            asChild
            className="flex-1"
            data-ocid={`order-browse-products-${order.id}`}
          >
            <Link
              to="/orders/$orderId/catalog"
              params={{ orderId: orderIdStr }}
            >
              <Package size={15} className="mr-1.5" />
              Browse Products
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="flex-1"
            data-ocid={`order-my-share-${order.id}`}
          >
            <Link to="/orders/$orderId/share" params={{ orderId: orderIdStr }}>
              <ShoppingCart size={15} className="mr-1.5" />
              My Share
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function OrderCardSkeleton() {
  return (
    <Card className="catalog-card">
      <CardContent className="p-5 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Skeleton className="h-6 w-14 rounded-md" />
        </div>
        <Skeleton className="h-4 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-9 flex-1 rounded-md" />
          <Skeleton className="h-9 flex-1 rounded-md" />
        </div>
      </CardContent>
    </Card>
  );
}

export function UserOrdersPage() {
  const { data: orders, isLoading: ordersLoading } = useOpenOrdersList();
  const { data: suppliers, isLoading: suppliersLoading } = useSuppliersList();

  const isLoading = ordersLoading || suppliersLoading;

  const supplierMap = new Map(
    (suppliers ?? []).map((s) => [s.id.toString(), s.name]),
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-foreground">
          Open Orders
        </h1>
        <p className="text-muted-foreground text-sm">
          Join an active group buy and add your share before it closes.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {Array.from({ length: 3 }, (_, i) => `skeleton-${i}`).map((key) => (
            <OrderCardSkeleton key={key} />
          ))}
        </div>
      ) : !orders || orders.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-16 text-center space-y-3"
          data-ocid="empty-open-orders"
        >
          <ShoppingBag size={40} className="text-muted-foreground/50" />
          <p className="font-display text-lg font-semibold text-foreground">
            No open orders at the moment
          </p>
          <p className="text-muted-foreground text-sm max-w-xs">
            Check back soon when the next group order is announced.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {orders.map((order) => (
            <OrderCard
              key={order.id.toString()}
              order={order}
              supplierName={supplierMap.get(order.supplierId.toString()) ?? "—"}
            />
          ))}
        </div>
      )}
    </div>
  );
}
