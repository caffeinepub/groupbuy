import { useActor } from "@caffeineai/core-infrastructure";
import { useQueries } from "@tanstack/react-query";
import {
  CheckCheck,
  ChevronDown,
  ChevronUp,
  Inbox,
  Mail,
  MailOpen,
} from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Skeleton } from "../../components/ui/skeleton";
import { useMessageReadState } from "../../hooks/useMessageReadState";
import { useOrdersList } from "../../hooks/useOrders";
import { actorFactory } from "../../lib/actor";
import type { Message, Order } from "../../types";

function formatDate(ts: bigint): string {
  const ms = Number(ts / BigInt(1_000_000));
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function MessageRow({
  message,
  isRead,
  onMarkRead,
}: {
  message: Message;
  isRead: boolean;
  onMarkRead: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const idStr = message.id.toString();

  function handleExpand() {
    setExpanded((v) => !v);
    if (!isRead) onMarkRead();
  }

  return (
    <div
      className={`border rounded-lg transition-colors ${
        isRead ? "border-border bg-card" : "border-primary/30 bg-primary/5"
      }`}
      data-ocid={`inbox-message-${idStr}`}
    >
      <button
        type="button"
        onClick={handleExpand}
        className="w-full flex items-start gap-3 p-4 text-left"
        aria-expanded={expanded}
      >
        <span className="mt-0.5 shrink-0">
          {isRead ? (
            <MailOpen size={16} className="text-muted-foreground" />
          ) : (
            <Mail size={16} className="text-primary" />
          )}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-sm font-semibold truncate ${isRead ? "text-foreground" : "text-foreground"}`}
            >
              {message.subject}
            </span>
            {!isRead && (
              <Badge
                className="text-[10px] px-1.5 py-0 bg-primary/15 text-primary border-primary/30 shrink-0"
                variant="outline"
              >
                New
              </Badge>
            )}
          </div>
          {!expanded && (
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
              {message.body.slice(0, 100)}
              {message.body.length > 100 ? "…" : ""}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-1">
            {formatDate(message.createdAt)}
          </p>
        </div>
        <span className="shrink-0 text-muted-foreground mt-0.5">
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-0 border-t border-border/60 mt-0">
          <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed pt-3">
            {message.body}
          </p>
        </div>
      )}
    </div>
  );
}

function OrderMessageGroup({
  order,
  messages,
}: {
  order: Order;
  messages: Message[];
}) {
  const { isRead, markAsRead, markAllAsRead, unreadCount } =
    useMessageReadState();
  const messageIds = messages.map((m) => m.id.toString());
  const unread = unreadCount(messageIds);

  return (
    <div className="space-y-3" data-ocid={`inbox-order-group-${order.id}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display font-semibold text-base text-foreground truncate">
            {order.description}
          </h2>
          <p className="text-xs text-muted-foreground">
            {messages.length} message{messages.length !== 1 ? "s" : ""}
            {unread > 0 && (
              <span className="ml-1.5 text-primary font-medium">
                · {unread} unread
              </span>
            )}
          </p>
        </div>
        {unread > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 text-xs h-7"
            onClick={() => markAllAsRead(messageIds)}
            data-ocid={`inbox-mark-all-read-${order.id}`}
          >
            <CheckCheck size={13} className="mr-1" />
            Mark all read
          </Button>
        )}
      </div>
      <div className="space-y-2">
        {messages.map((msg) => (
          <MessageRow
            key={msg.id.toString()}
            message={msg}
            isRead={isRead(msg.id.toString())}
            onMarkRead={() => markAsRead(msg.id.toString())}
          />
        ))}
      </div>
    </div>
  );
}

function InboxSkeleton() {
  return (
    <div className="space-y-6">
      {[0, 1].map((i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-24" />
          {[0, 1, 2].map((j) => (
            <Skeleton key={j} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function InboxPage() {
  const { actor, isFetching: actorFetching } = useActor(actorFactory);

  // Fetch all orders (admins see all, users see open + their own via listOrders)
  const { data: orders, isLoading: ordersLoading } = useOrdersList();

  // Fan out messages queries per order
  const orderIds = (orders ?? []).map((o) => o.id);
  const messageQueries = useQueries({
    queries: orderIds.map((orderId) => ({
      queryKey: ["messages", "order", orderId.toString()],
      queryFn: async (): Promise<Message[]> => {
        if (!actor) return [];
        return actor.listOrderMessages(orderId);
      },
      enabled: !!actor && !actorFetching,
      staleTime: 30 * 1000,
    })),
  });

  const { markAllAsRead, unreadCount } = useMessageReadState();

  const isLoading = ordersLoading || messageQueries.some((q) => q.isLoading);

  // Build groups: only orders that have at least one message
  const groups: { order: Order; messages: Message[] }[] = [];
  for (let i = 0; i < (orders ?? []).length; i++) {
    const msgs = messageQueries[i]?.data ?? [];
    if (msgs.length > 0) {
      groups.push({ order: (orders ?? [])[i], messages: msgs });
    }
  }

  // Reverse chronological by most-recent message
  groups.sort((a, b) => {
    const latestA = Math.max(...a.messages.map((m) => Number(m.createdAt)));
    const latestB = Math.max(...b.messages.map((m) => Number(m.createdAt)));
    return latestB - latestA;
  });

  const allMessageIds = groups.flatMap((g) =>
    g.messages.map((m) => m.id.toString()),
  );
  const totalUnread = unreadCount(allMessageIds);

  return (
    <div
      className="max-w-2xl mx-auto px-4 py-8 space-y-6"
      data-ocid="inbox-page"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
            <Inbox size={22} className="text-primary" />
            Inbox
          </h1>
          <p className="text-muted-foreground text-sm">
            Messages from order coordinators.
          </p>
        </div>
        {totalUnread > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => markAllAsRead(allMessageIds)}
            data-ocid="inbox-mark-all-read-global"
          >
            <CheckCheck size={14} className="mr-1.5" />
            Mark all as read
          </Button>
        )}
      </div>

      {/* Content */}
      {isLoading ? (
        <InboxSkeleton />
      ) : groups.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-20 text-center space-y-3"
          data-ocid="inbox-empty-state"
        >
          <Inbox size={40} className="text-muted-foreground/40" />
          <p className="font-display text-lg font-semibold text-foreground">
            No messages yet
          </p>
          <p className="text-muted-foreground text-sm max-w-xs">
            Order coordinators will send messages here when there are updates
            about your group buys.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groups.map(({ order, messages }) => (
            <OrderMessageGroup
              key={order.id.toString()}
              order={order}
              messages={messages}
            />
          ))}
        </div>
      )}
    </div>
  );
}
