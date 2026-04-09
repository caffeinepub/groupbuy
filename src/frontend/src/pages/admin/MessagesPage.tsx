import { AlertCircle, MessageSquare, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Skeleton } from "../../components/ui/skeleton";
import { Textarea } from "../../components/ui/textarea";
import {
  useCreateMessage,
  useDeleteMessage,
  useOrderMessages,
} from "../../hooks/useMessages";
import { useOrdersList } from "../../hooks/useOrders";
import type { Message, Order } from "../../types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(createdAt: bigint): string {
  // createdAt is nanoseconds (Int from Motoko Time.now())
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

function abbrevPrincipal(p: { toText?: () => string } | string): string {
  const text =
    typeof p === "string"
      ? p
      : typeof p?.toText === "function"
        ? p.toText()
        : String(p);
  if (text.length <= 12) return text;
  return `${text.slice(0, 5)}…${text.slice(-5)}`;
}

// ─── Message card ─────────────────────────────────────────────────────────────

function MessageCard({
  message,
  onDeleteRequest,
  deleting,
}: {
  message: Message;
  orderId: bigint;
  onDeleteRequest: (id: bigint) => void;
  deleting: bigint | null;
}) {
  const isDeletingThis = deleting === message.id;

  return (
    <Card
      className="bg-card border-border"
      data-ocid={`message-card-${message.id}`}
    >
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex-1 min-w-0 space-y-1">
            <p className="font-semibold text-foreground text-sm leading-snug">
              {message.subject}
            </p>
            <p className="text-xs text-muted-foreground">
              {abbrevPrincipal(message.authorId)} &middot;{" "}
              {formatDate(message.createdAt)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0 -mt-1 -mr-2"
            onClick={() => onDeleteRequest(message.id)}
            disabled={isDeletingThis}
            aria-label="Delete message"
            data-ocid={`message-delete-${message.id}`}
          >
            {isDeletingThis ? (
              <span className="animate-spin h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <Trash2 size={14} />
            )}
          </Button>
        </div>
        <p className="mt-3 text-sm text-foreground whitespace-pre-line leading-relaxed">
          {message.body}
        </p>
      </CardContent>
    </Card>
  );
}

// ─── Compose form ─────────────────────────────────────────────────────────────

function ComposeForm({
  orderId,
  disabled,
}: {
  orderId: bigint;
  disabled?: boolean;
}) {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const { mutate: createMessage, isPending } = useCreateMessage();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !body.trim()) return;
    createMessage(
      { orderId, subject: subject.trim(), body: body.trim() },
      {
        onSuccess: () => {
          setSubject("");
          setBody("");
        },
      },
    );
  }

  return (
    <Card className="bg-card border-border" data-ocid="compose-message-form">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
          <Send size={14} />
          Send a Message
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="msg-subject" className="text-sm font-medium">
              Subject <span className="text-destructive">*</span>
            </Label>
            <Input
              id="msg-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Order closing soon — 2 units still needed"
              maxLength={200}
              required
              disabled={disabled || isPending}
              data-ocid="compose-subject-input"
            />
            <p className="text-xs text-muted-foreground text-right">
              {subject.length}/200
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="msg-body" className="text-sm font-medium">
              Message <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="msg-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write your message to participants…"
              rows={4}
              maxLength={2000}
              required
              disabled={disabled || isPending}
              className="resize-y min-h-[96px]"
              data-ocid="compose-body-input"
            />
            <p className="text-xs text-muted-foreground text-right">
              {body.length}/2000
            </p>
          </div>

          <Button
            type="submit"
            disabled={!subject.trim() || !body.trim() || isPending || disabled}
            className="w-full sm:w-auto"
            data-ocid="compose-send-btn"
          >
            {isPending ? (
              <>
                <span className="animate-spin h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent mr-2" />
                Sending…
              </>
            ) : (
              <>
                <Send size={14} className="mr-1.5" />
                Send Message
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function MessagesPage() {
  const { data: orders, isLoading: ordersLoading } = useOrdersList();
  const [selectedOrderId, setSelectedOrderId] = useState<bigint | null>(null);
  const [deletingId, setDeletingId] = useState<bigint | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<bigint | null>(null);

  // Auto-select first open order when data loads
  const effectiveOrderId: bigint | undefined = (() => {
    if (selectedOrderId !== null) return selectedOrderId;
    if (!orders || orders.length === 0) return undefined;
    const firstOpen = orders.find((o: Order) => !o.closed);
    return firstOpen?.id ?? orders[0].id;
  })();

  const {
    data: messages,
    isLoading: messagesLoading,
    isError,
  } = useOrderMessages(effectiveOrderId);
  const { mutate: deleteMessage } = useDeleteMessage();

  function handleDeleteRequest(id: bigint) {
    setPendingDeleteId(id);
  }

  function confirmDelete() {
    if (pendingDeleteId === null || effectiveOrderId === undefined) return;
    setDeletingId(pendingDeleteId);
    deleteMessage(
      { id: pendingDeleteId, orderId: effectiveOrderId },
      {
        onSettled: () => {
          setDeletingId(null);
          setPendingDeleteId(null);
        },
      },
    );
  }

  const sorted = [...(messages ?? [])].sort(
    (a, b) => Number(b.createdAt) - Number(a.createdAt),
  );

  return (
    <div
      className="max-w-2xl mx-auto px-4 py-8 space-y-6"
      data-ocid="messages-page"
    >
      {/* Page header */}
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold text-foreground flex items-center gap-2">
          <MessageSquare size={22} className="text-primary" />
          Messages
        </h1>
        <p className="text-muted-foreground text-sm">
          Send updates and announcements to order participants.
        </p>
      </div>

      {/* Order selector */}
      <div className="space-y-1.5">
        <Label htmlFor="order-select" className="text-sm font-medium">
          Order
        </Label>
        {ordersLoading ? (
          <Skeleton className="h-9 w-full rounded-md" />
        ) : !orders || orders.length === 0 ? (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/40 border border-border text-sm text-muted-foreground">
            <AlertCircle size={15} />
            No orders available. Create an order first.
          </div>
        ) : (
          <select
            id="order-select"
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
            value={
              effectiveOrderId !== undefined ? effectiveOrderId.toString() : ""
            }
            onChange={(e) =>
              setSelectedOrderId(e.target.value ? BigInt(e.target.value) : null)
            }
            data-ocid="order-selector"
          >
            {orders.map((o: Order) => (
              <option key={o.id.toString()} value={o.id.toString()}>
                {o.description}
                {o.closed ? " (Closed)" : " (Open)"}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* No order selected */}
      {effectiveOrderId === undefined && !ordersLoading && (
        <div
          className="text-center py-12 text-muted-foreground text-sm"
          data-ocid="no-order-selected"
        >
          Select an order to view and send messages.
        </div>
      )}

      {/* Messages list */}
      {effectiveOrderId !== undefined && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              Messages
            </h2>
            {!messagesLoading && sorted.length > 0 && (
              <Badge variant="secondary" className="text-xs">
                {sorted.length}
              </Badge>
            )}
          </div>

          {messagesLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-28 rounded-lg" />
              ))}
            </div>
          ) : isError ? (
            <div
              className="flex items-center gap-2 p-4 rounded-lg bg-destructive/8 border border-destructive/20 text-sm text-destructive"
              data-ocid="messages-error"
            >
              <AlertCircle size={15} />
              Failed to load messages. Please try again.
            </div>
          ) : sorted.length === 0 ? (
            <div
              className="text-center py-10 text-muted-foreground text-sm border border-dashed border-border rounded-lg"
              data-ocid="messages-empty"
            >
              No messages for this order yet. Send the first message below.
            </div>
          ) : (
            <div className="space-y-3" data-ocid="messages-list">
              {sorted.map((msg) => (
                <MessageCard
                  key={msg.id.toString()}
                  message={msg}
                  orderId={effectiveOrderId}
                  onDeleteRequest={handleDeleteRequest}
                  deleting={deletingId}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete confirmation */}
      {pendingDeleteId !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm px-4"
          data-ocid="delete-confirm-overlay"
        >
          <Card className="w-full max-w-sm bg-card border-border shadow-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold">
                Delete message?
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                This message will be permanently deleted. This action cannot be
                undone.
              </p>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPendingDeleteId(null)}
                  disabled={deletingId !== null}
                  data-ocid="delete-cancel-btn"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={confirmDelete}
                  disabled={deletingId !== null}
                  data-ocid="delete-confirm-btn"
                >
                  {deletingId !== null ? "Deleting…" : "Delete"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Compose form */}
      {effectiveOrderId !== undefined && (
        <ComposeForm orderId={effectiveOrderId} />
      )}
    </div>
  );
}
