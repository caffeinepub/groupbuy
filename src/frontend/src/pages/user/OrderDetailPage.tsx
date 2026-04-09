import { Link, useParams } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarDays,
  ExternalLink,
  Info,
  MessageSquare,
  Package,
  ShoppingCart,
  Truck,
  User,
} from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { useOrderMessages } from "../../hooks/useMessages";
import { useOrder } from "../../hooks/useOrders";
import { useSuppliersList } from "../../hooks/useSuppliers";
import type { Message } from "../../types";

function formatClosingDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatMessageDate(createdAt: bigint): string {
  const ms = Number(createdAt) / 1_000_000;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-border last:border-0">
      <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-0.5">
          {label}
        </p>
        <div className="text-sm text-foreground">{children}</div>
      </div>
    </div>
  );
}

export function OrderDetailPage() {
  const { orderId } = useParams({ strict: false }) as { orderId: string };
  const parsedId = BigInt(orderId ?? "0");

  const { data: order, isLoading: orderLoading } = useOrder(parsedId);
  const { data: suppliers, isLoading: suppliersLoading } = useSuppliersList();
  const { data: messages, isLoading: messagesLoading } = useOrderMessages(
    order?.id,
  );

  const isLoading = orderLoading || suppliersLoading;

  const supplierName = order
    ? ((suppliers ?? []).find((s) => s.id === order.supplierId)?.name ?? "—")
    : "—";

  const sortedMessages = [...(messages ?? [])].sort(
    (a, b) => Number(b.createdAt) - Number(a.createdAt),
  );

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
        <Skeleton className="h-64 rounded-lg" />
        <div className="flex gap-3">
          <Skeleton className="h-10 flex-1 rounded-md" />
          <Skeleton className="h-10 flex-1 rounded-md" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-muted-foreground">Order not found.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/orders">Back to Orders</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-start gap-3 flex-wrap">
          <h1 className="font-display text-2xl font-bold text-foreground break-words flex-1">
            {order.description}
          </h1>
          {order.closed ? (
            <Badge
              className="badge-status-destructive shrink-0"
              data-ocid="order-status-closed"
            >
              Closed
            </Badge>
          ) : (
            <Badge
              className="badge-status-primary shrink-0"
              data-ocid="order-status-open"
            >
              Open
            </Badge>
          )}
        </div>
        <p className="text-muted-foreground text-sm">{supplierName}</p>
      </div>

      {/* Closed notice */}
      {order.closed && (
        <div
          className="flex items-start gap-3 p-4 rounded-lg bg-destructive/8 border border-destructive/20 text-sm text-destructive"
          data-ocid="order-closed-notice"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>This order is closed — no more items can be added.</span>
        </div>
      )}

      {/* Details card */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-0">
          <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Order Details
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <InfoRow icon={<CalendarDays size={16} />} label="Closing Date">
            {formatClosingDate(order.closingDate)}
          </InfoRow>

          {order.shippingCost !== undefined && (
            <InfoRow icon={<Truck size={16} />} label="Shipping">
              Shipping cost of{" "}
              <span className="font-semibold">
                {order.shippingCost.toLocaleString("en-US", {
                  style: "currency",
                  currency: "USD",
                  minimumFractionDigits: 2,
                })}
              </span>{" "}
              will be split among all participants.
            </InfoRow>
          )}

          {order.paymentInfo && (
            <InfoRow icon={<Info size={16} />} label="Payment Info">
              <span className="whitespace-pre-line">{order.paymentInfo}</span>
            </InfoRow>
          )}

          {order.pickupInfo && (
            <InfoRow icon={<Package size={16} />} label="Pickup Info">
              <span className="whitespace-pre-line">{order.pickupInfo}</span>
            </InfoRow>
          )}

          {order.moreInfoUrl && (
            <InfoRow icon={<ExternalLink size={16} />} label="More Info">
              <a
                href={order.moreInfoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline break-all"
                data-ocid="order-more-info-link"
              >
                {order.moreInfoUrl}
              </a>
            </InfoRow>
          )}

          {order.coordinatorId && (
            <InfoRow icon={<User size={16} />} label="Coordinator">
              <span className="font-mono text-xs break-all">
                {order.coordinatorId.toString()}
              </span>
            </InfoRow>
          )}
        </CardContent>
      </Card>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          asChild
          className="flex-1"
          data-ocid="order-browse-products-btn"
        >
          <Link to="/orders/$orderId/catalog" params={{ orderId }}>
            <Package size={15} className="mr-1.5" />
            Browse Products
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="flex-1"
          data-ocid="order-my-share-btn"
        >
          <Link to="/orders/$orderId/share" params={{ orderId }}>
            <ShoppingCart size={15} className="mr-1.5" />
            My Order Share
          </Link>
        </Button>
      </div>

      {/* Messages section */}
      <div className="space-y-3" data-ocid="order-messages-section">
        <div className="flex items-center gap-2">
          <MessageSquare size={15} className="text-muted-foreground" />
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Messages from the organizer
          </h2>
        </div>

        {messagesLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20 rounded-lg" />
            <Skeleton className="h-20 rounded-lg" />
          </div>
        ) : sortedMessages.length === 0 ? (
          <p
            className="text-sm text-muted-foreground py-4 text-center border border-dashed border-border rounded-lg"
            data-ocid="messages-empty-state"
          >
            No messages for this order.
          </p>
        ) : (
          <div className="space-y-3" data-ocid="messages-list">
            {sortedMessages.map((msg: Message) => (
              <Card
                key={msg.id.toString()}
                className="bg-muted/30 border-border"
                data-ocid={`user-message-${msg.id}`}
              >
                <CardContent className="pt-4 pb-4">
                  <p className="font-semibold text-foreground text-sm leading-snug">
                    {msg.subject}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 mb-3">
                    {formatMessageDate(msg.createdAt)}
                  </p>
                  <p className="text-sm text-foreground whitespace-pre-line leading-relaxed">
                    {msg.body}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
