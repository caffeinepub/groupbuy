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
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  BarChart2,
  CalendarDays,
  ClipboardList,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { OrderItemStatus } from "../../backend";
import type { SupplierPublic } from "../../backend.d";
import {
  useAllOrderItems,
  useRemoveOrderItemByAdmin,
} from "../../hooks/useOrderItems";
import {
  useCloseOrder,
  useCreateOrder,
  useDeleteOrder,
  useOrder,
  useOrdersList,
  useReopenOrder,
  useUpdateOrder,
} from "../../hooks/useOrders";
import { useProductsList } from "../../hooks/useProducts";
import { useSuppliersList } from "../../hooks/useSuppliers";
import {
  formatCurrency,
  formatOrderDate,
  unitMeasureLabel,
} from "../../lib/utils";
import type { Order, OrderItem } from "../../types";

// ─── Types ────────────────────────────────────────────────────────────────────

type ModalState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; order: Order }
  | { mode: "delete"; order: Order }
  | { mode: "toggle"; order: Order }
  | { mode: "remove-item"; item: OrderItem; orderId: bigint };

interface OrderFormValues {
  supplier_id: string;
  description: string;
  closing_date: string;
  shipping_cost: string;
  payment_info: string;
  pickup_info: string;
  more_info_url: string;
  coordinator_id: string;
}

// ─── Main page ────────────────────────────────────────────────────────────────

export function AdminOrdersPage() {
  const { data: orders, isLoading, isError } = useOrdersList();
  const { data: suppliers } = useSuppliersList();
  const [selectedOrderId, setSelectedOrderId] = useState<bigint | null>(null);
  const [modal, setModal] = useState<ModalState>({ mode: "closed" });

  const closeModal = () => setModal({ mode: "closed" });

  const createMutation = useCreateOrder();
  const updateMutation = useUpdateOrder();
  const deleteMutation = useDeleteOrder();
  const closeMutation = useCloseOrder();
  const reopenMutation = useReopenOrder();
  const removeItemMutation = useRemoveOrderItemByAdmin();

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    closeMutation.isPending ||
    reopenMutation.isPending;

  // ── Helpers ────────────────────────────────────────────────────────────────

  const supplierName = (id: bigint) =>
    suppliers?.find((s) => s.id === id)?.name ?? `Supplier #${id}`;

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCreate = async (values: OrderFormValues) => {
    try {
      const input = buildOrderInput(values);
      await createMutation.mutateAsync(
        input as unknown as Record<string, unknown>,
      );
      toast.success("Order created");
      closeModal();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create order",
      );
    }
  };

  const handleUpdate = async (values: OrderFormValues) => {
    if (modal.mode !== "edit") return;
    try {
      const input = buildOrderInput(values);
      await updateMutation.mutateAsync({
        id: modal.order.id,
        input: input as unknown as Record<string, unknown>,
      });
      toast.success("Order updated");
      closeModal();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update order",
      );
    }
  };

  const handleDelete = async () => {
    if (modal.mode !== "delete") return;
    try {
      await deleteMutation.mutateAsync(modal.order.id);
      toast.success("Order deleted");
      closeModal();
      if (selectedOrderId === modal.order.id) setSelectedOrderId(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete order",
      );
    }
  };

  const handleToggle = async () => {
    if (modal.mode !== "toggle") return;
    const order = modal.order;
    try {
      if (order.closed) {
        await reopenMutation.mutateAsync(order.id);
        toast.success("Order reopened");
      } else {
        await closeMutation.mutateAsync(order.id);
        toast.success("Order closed");
      }
      closeModal();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update status",
      );
    }
  };

  const handleRemoveItem = async (reason: string) => {
    if (modal.mode !== "remove-item") return;
    try {
      await removeItemMutation.mutateAsync({
        id: modal.item.id,
        reason,
        orderId: modal.orderId,
      });
      toast.success("Item removed");
      closeModal();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove item");
    }
  };

  // ── Sorted orders ─────────────────────────────────────────────────────────

  const sortedOrders = [...(orders ?? [])].sort((a, b) => {
    if (a.closed !== b.closed) return a.closed ? 1 : -1;
    if (!a.closed) return a.closingDate < b.closingDate ? -1 : 1;
    return b.closingDate < a.closingDate ? -1 : 1;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* ── Page header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          {selectedOrderId && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedOrderId(null)}
              aria-label="Back to orders"
              className="shrink-0 h-8 w-8"
            >
              <ArrowLeft size={16} />
            </Button>
          )}
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
            <ClipboardList size={20} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-display font-semibold text-foreground">
              {selectedOrderId ? "Order Detail" : "Orders"}
            </h1>
            <p className="text-sm text-muted-foreground hidden sm:block">
              {selectedOrderId
                ? "View items and manage this group order"
                : "Manage group orders for your community"}
            </p>
          </div>
        </div>
        {!selectedOrderId && (
          <Button
            onClick={() => setModal({ mode: "create" })}
            data-ocid="create-order-btn"
            className="shrink-0"
          >
            <Plus size={16} />
            <span className="hidden sm:inline ml-1">Create order</span>
            <span className="sm:hidden ml-1">Create</span>
          </Button>
        )}
      </div>

      {/* ── Content ──────────────────────────────────────────────────────────── */}
      {selectedOrderId ? (
        <OrderDetailView
          orderId={selectedOrderId}
          supplierName={supplierName}
          suppliers={suppliers ?? []}
          onRemoveItem={(item) =>
            setModal({ mode: "remove-item", item, orderId: selectedOrderId })
          }
          onEdit={(order) => setModal({ mode: "edit", order })}
          onToggle={(order) => setModal({ mode: "toggle", order })}
          onDelete={(order) => setModal({ mode: "delete", order })}
        />
      ) : isLoading ? (
        <OrdersSkeleton />
      ) : isError ? (
        <ErrorState />
      ) : !sortedOrders.length ? (
        <EmptyState onAdd={() => setModal({ mode: "create" })} />
      ) : (
        <OrdersTable
          orders={sortedOrders}
          supplierName={supplierName}
          onSelect={(id) => setSelectedOrderId(id)}
          onEdit={(o) => setModal({ mode: "edit", order: o })}
          onToggle={(o) => setModal({ mode: "toggle", order: o })}
          onDelete={(o) => setModal({ mode: "delete", order: o })}
        />
      )}

      {/* ── Create / Edit modal ───────────────────────────────────────────────── */}
      <Dialog
        open={modal.mode === "create" || modal.mode === "edit"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent
          className="sm:max-w-lg max-h-[90vh] overflow-y-auto"
          data-ocid="order-dialog"
        >
          <DialogHeader>
            <DialogTitle>
              {modal.mode === "edit" ? "Edit order" : "Create order"}
            </DialogTitle>
            <DialogDescription>
              {modal.mode === "edit"
                ? "Update the order details below."
                : "Set up a new group order for a supplier."}
            </DialogDescription>
          </DialogHeader>
          <OrderForm
            order={modal.mode === "edit" ? modal.order : null}
            suppliers={suppliers ?? []}
            onSubmit={modal.mode === "edit" ? handleUpdate : handleCreate}
            onCancel={closeModal}
            isLoading={isMutating}
          />
        </DialogContent>
      </Dialog>

      {/* ── Close/Reopen confirm ──────────────────────────────────────────────── */}
      <Dialog
        open={modal.mode === "toggle"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="sm:max-w-sm" data-ocid="toggle-order-dialog">
          <DialogHeader>
            <DialogTitle>
              {modal.mode === "toggle" && modal.order.closed
                ? "Reopen order"
                : "Close order"}
            </DialogTitle>
            <DialogDescription>
              {modal.mode === "toggle" && modal.order.closed
                ? "Participants will be able to add items again."
                : "Participants will no longer be able to add or change items."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={closeModal}
              disabled={isMutating}
            >
              Cancel
            </Button>
            <Button
              variant={
                modal.mode === "toggle" && modal.order.closed
                  ? "default"
                  : "destructive"
              }
              onClick={handleToggle}
              disabled={isMutating}
              data-ocid="toggle-confirm-btn"
            >
              {isMutating
                ? "Saving…"
                : modal.mode === "toggle" && modal.order.closed
                  ? "Reopen"
                  : "Close order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete confirm ───────────────────────────────────────────────────── */}
      <Dialog
        open={modal.mode === "delete"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="sm:max-w-sm" data-ocid="delete-order-dialog">
          <DialogHeader>
            <DialogTitle>Delete order</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>
                {modal.mode === "delete" ? modal.order.description : ""}
              </strong>
              ? This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={closeModal}
              disabled={isMutating}
              data-ocid="delete-cancel-btn"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isMutating}
              data-ocid="delete-confirm-btn"
            >
              {isMutating ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Remove item dialog ────────────────────────────────────────────────── */}
      <RemoveItemDialog
        open={modal.mode === "remove-item"}
        onClose={closeModal}
        onConfirm={handleRemoveItem}
        isLoading={removeItemMutation.isPending}
      />
    </div>
  );
}

// ─── Build order input from form values ───────────────────────────────────────

function buildOrderInput(values: OrderFormValues) {
  const shippingCost = Number.parseFloat(values.shipping_cost);
  return {
    supplierId: BigInt(values.supplier_id),
    description: values.description.trim(),
    closingDate: values.closing_date,
    shippingCost: Number.isNaN(shippingCost) ? undefined : shippingCost,
    paymentInfo: values.payment_info.trim() || undefined,
    pickupInfo: values.pickup_info.trim() || undefined,
    moreInfoUrl: values.more_info_url.trim() || undefined,
    coordinatorId: undefined,
  };
}

// ─── Orders table ─────────────────────────────────────────────────────────────

interface OrdersTableProps {
  orders: Order[];
  supplierName: (id: bigint) => string;
  onSelect: (id: bigint) => void;
  onEdit: (o: Order) => void;
  onToggle: (o: Order) => void;
  onDelete: (o: Order) => void;
}

function OrdersTable({
  orders,
  supplierName,
  onSelect,
  onEdit,
  onToggle,
  onDelete,
}: OrdersTableProps) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block rounded-lg border border-border overflow-hidden">
        <table className="w-full table-compact">
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Description
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Supplier
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Closing date
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Status
              </th>
              <th className="px-4 py-3 w-32" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {orders.map((order) => (
              <tr
                key={order.id.toString()}
                className="table-row-hover cursor-pointer"
                onClick={() => onSelect(order.id)}
                onKeyDown={(e) => e.key === "Enter" && onSelect(order.id)}
                data-ocid="order-row"
              >
                <td className="px-4 py-3 font-medium text-foreground min-w-0">
                  <span className="line-clamp-1">{order.description}</span>
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {supplierName(order.supplierId)}
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays
                      size={13}
                      className="text-muted-foreground/60"
                    />
                    {formatOrderDate(order.closingDate)}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge closed={order.closed} />
                </td>
                <td className="px-4 py-3">
                  <div
                    className="flex items-center gap-1 justify-end"
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    role="presentation"
                  >
                    <Link
                      to="/admin/orders/$orderId/summary"
                      params={{ orderId: order.id.toString() }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`View summary for ${order.description}`}
                        data-ocid="view-summary-btn"
                        className="h-8 w-8 transition-colors duration-200"
                      >
                        <BarChart2 size={14} />
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(order)}
                      aria-label={`Edit ${order.description}`}
                      data-ocid="edit-order-btn"
                      className="h-8 w-8 transition-colors duration-200"
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onToggle(order)}
                      aria-label={order.closed ? "Reopen order" : "Close order"}
                      data-ocid="toggle-order-btn"
                      className="h-8 w-8 transition-colors duration-200"
                    >
                      {order.closed ? (
                        <LockOpen size={14} />
                      ) : (
                        <Lock size={14} />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(order)}
                      aria-label={`Delete ${order.description}`}
                      data-ocid="delete-order-btn"
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 transition-colors duration-200"
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card stack */}
      <div className="md:hidden space-y-3" data-ocid="orders-card-list">
        {orders.map((order) => (
          <div
            key={order.id.toString()}
            className="bg-card border border-border rounded-lg overflow-hidden"
            data-ocid="order-card"
          >
            {/* Clickable area → detail view */}
            <button
              type="button"
              className="w-full text-left p-4 space-y-1 hover:bg-muted/20 active:bg-muted/30 transition-colors duration-200"
              onClick={() => onSelect(order.id)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">
                    {order.description}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {supplierName(order.supplierId)}
                  </p>
                </div>
                <StatusBadge closed={order.closed} />
              </div>
              <p className="text-xs text-muted-foreground inline-flex items-center gap-1">
                <CalendarDays size={12} />
                {formatOrderDate(order.closingDate)}
              </p>
            </button>
            {/* Action row */}
            <div className="flex gap-1 justify-end px-3 pb-3 border-t border-border pt-2">
              <Link
                to="/admin/orders/$orderId/summary"
                params={{ orderId: order.id.toString() }}
              >
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="View summary"
                  data-ocid="view-summary-btn"
                  className="h-8 w-8 transition-colors duration-200"
                >
                  <BarChart2 size={14} />
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onEdit(order)}
                aria-label={`Edit ${order.description}`}
                data-ocid="edit-order-btn"
                className="h-8 w-8 transition-colors duration-200"
              >
                <Pencil size={14} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onToggle(order)}
                aria-label={order.closed ? "Reopen" : "Close"}
                data-ocid="toggle-order-btn"
                className="h-8 w-8 transition-colors duration-200"
              >
                {order.closed ? <LockOpen size={14} /> : <Lock size={14} />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onDelete(order)}
                aria-label="Delete"
                data-ocid="delete-order-btn"
                className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 transition-colors duration-200"
              >
                <Trash2 size={14} />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Order detail view ────────────────────────────────────────────────────────

interface OrderDetailViewProps {
  orderId: bigint;
  supplierName: (id: bigint) => string;
  suppliers: SupplierPublic[];
  onRemoveItem: (item: OrderItem) => void;
  onEdit: (order: Order) => void;
  onToggle: (order: Order) => void;
  onDelete: (order: Order) => void;
}

function OrderDetailView({
  orderId,
  supplierName,
  onRemoveItem,
  onEdit,
  onToggle,
  onDelete,
}: OrderDetailViewProps) {
  const { data: order, isLoading: orderLoading } = useOrder(orderId);
  const { data: items, isLoading: itemsLoading } = useAllOrderItems(orderId);
  const { data: products, isLoading: productsLoading } = useProductsList(
    order?.supplierId,
  );

  if (orderLoading) return <OrderDetailSkeleton />;
  if (!order) {
    return (
      <p className="text-muted-foreground text-sm py-8 text-center">
        Order not found.
      </p>
    );
  }

  const productMap = new Map<string, ProductInfo>(
    (products ?? []).map((p) => [
      p.id.toString(),
      {
        name: p.name,
        unitMeasure: p.unit_measure,
        unitSplittable: p.unit_splittable,
        unitVolumeWeight: p.unit_volume_weight,
      },
    ]),
  );

  const activeItems = (items ?? []).filter(
    (item) => item.status === OrderItemStatus.active,
  );
  const removedItems = (items ?? []).filter(
    (item) => item.status === OrderItemStatus.removed_by_admin,
  );

  return (
    <div className="space-y-6">
      {/* ── Order summary card ──────────────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-lg p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {order.description}
            </h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              {supplierName(order.supplierId)}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <StatusBadge closed={order.closed} />
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(order)}
              data-ocid="detail-edit-btn"
            >
              <Pencil size={13} className="mr-1" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onToggle(order)}
              data-ocid="detail-toggle-btn"
            >
              {order.closed ? (
                <LockOpen size={13} className="mr-1" />
              ) : (
                <Lock size={13} className="mr-1" />
              )}
              {order.closed ? "Reopen" : "Close"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(order)}
              className="text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
              data-ocid="detail-delete-btn"
            >
              <Trash2 size={13} className="mr-1" />
              Delete
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-border pt-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">
              Closing date
            </p>
            <p className="text-foreground">
              {formatOrderDate(order.closingDate)}
            </p>
          </div>
          {order.shippingCost !== undefined && (
            <div>
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">
                Shipping cost
              </p>
              <p className="text-foreground">
                {formatCurrency(order.shippingCost)}
              </p>
            </div>
          )}
          {order.moreInfoUrl && (
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">
                More info
              </p>
              <a
                href={order.moreInfoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline text-sm break-all"
              >
                {order.moreInfoUrl}
              </a>
            </div>
          )}
          {order.paymentInfo && (
            <div className="col-span-2 sm:col-span-4">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">
                Payment info
              </p>
              <p className="text-foreground text-sm whitespace-pre-wrap">
                {order.paymentInfo}
              </p>
            </div>
          )}
          {order.pickupInfo && (
            <div className="col-span-2 sm:col-span-4">
              <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">
                Pickup info
              </p>
              <p className="text-foreground text-sm whitespace-pre-wrap">
                {order.pickupInfo}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Active items ────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground uppercase tracking-wider">
          Order items ({activeItems.length})
        </h3>
        {itemsLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }, (_, i) => `sk-${i}`).map((k) => (
              <Skeleton key={k} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : activeItems.length === 0 ? (
          <div
            className="text-center py-8 border border-dashed border-border rounded-lg text-muted-foreground text-sm"
            data-ocid="order-items-empty"
          >
            No items in this order yet.
          </div>
        ) : (
          <ItemsTable
            items={activeItems}
            showRemove={!order.closed}
            onRemove={onRemoveItem}
            productMap={productMap}
            productsLoading={productsLoading}
          />
        )}
      </div>

      {/* ── Removed items ───────────────────────────────────────────────────── */}
      {removedItems.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
            <TriangleAlert size={14} className="text-destructive/60" />
            Removed items ({removedItems.length})
          </h3>
          <ItemsTable
            items={removedItems}
            showRemove={false}
            onRemove={() => {}}
            productMap={productMap}
            productsLoading={productsLoading}
          />
        </div>
      )}
    </div>
  );
}

// ─── Items table ──────────────────────────────────────────────────────────────

interface ProductInfo {
  name: string;
  unitMeasure: string;
  unitSplittable: boolean;
  unitVolumeWeight: number;
}

function ItemsTable({
  items,
  showRemove,
  onRemove,
  productMap,
  productsLoading,
}: {
  items: OrderItem[];
  showRemove: boolean;
  onRemove: (item: OrderItem) => void;
  productMap: Map<string, ProductInfo>;
  productsLoading: boolean;
}) {
  const isRemoved =
    items.length > 0 && items[0].status === OrderItemStatus.removed_by_admin;

  const getProduct = (id: bigint): ProductInfo =>
    productMap.get(id.toString()) ?? {
      name: `Product #${id.toString()}`,
      unitMeasure: "",
      unitSplittable: false,
      unitVolumeWeight: 1,
    };

  return (
    <>
      {/* Desktop */}
      <div className="hidden md:block rounded-lg border border-border overflow-x-auto">
        <table className="w-full table-compact min-w-[540px]">
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                User
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Product
              </th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Qty
              </th>
              {isRemoved && (
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Removed reason
                </th>
              )}
              {showRemove && <th className="px-4 py-3 w-16" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {items.map((item) => {
              const reason = item.removedReason;
              const prod = getProduct(item.productId);
              return (
                <tr
                  key={item.id.toString()}
                  className={isRemoved ? "opacity-60" : ""}
                  data-ocid="order-item-row"
                >
                  <td className="px-4 py-3 text-sm table-cell-mono text-muted-foreground">
                    {truncatePrincipal(item.userId.toString())}
                  </td>
                  <td className="px-4 py-3 text-sm text-foreground">
                    {productsLoading ? (
                      <Skeleton className="h-4 w-32" />
                    ) : (
                      <span
                        className={
                          isRemoved ? "line-through text-muted-foreground" : ""
                        }
                      >
                        {prod.name}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-right text-foreground font-mono whitespace-nowrap">
                    {productsLoading ? (
                      <Skeleton className="h-4 w-12 ml-auto" />
                    ) : prod.unitSplittable ? (
                      `${item.quantity} ${unitMeasureLabel(prod.unitMeasure)}`
                    ) : (
                      `${Math.round(item.quantity)} × ${unitMeasureLabel(prod.unitMeasure)}`
                    )}
                  </td>
                  {isRemoved && (
                    <td className="px-4 py-3 text-xs text-muted-foreground italic">
                      {reason ?? "—"}
                    </td>
                  )}
                  {showRemove && (
                    <td className="px-4 py-3">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onRemove(item)}
                        aria-label="Remove item"
                        data-ocid="remove-item-btn"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <div className="md:hidden space-y-2" data-ocid="order-items-mobile">
        {items.map((item) => {
          const reason = item.removedReason;
          const prod = getProduct(item.productId);
          return (
            <div
              key={item.id.toString()}
              className={`bg-card border border-border rounded-lg p-3 ${isRemoved ? "opacity-60" : ""}`}
              data-ocid="order-item-card"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {productsLoading ? (
                    <Skeleton className="h-4 w-36 mb-1" />
                  ) : (
                    <p
                      className={`text-sm font-medium ${isRemoved ? "line-through text-muted-foreground" : "text-foreground"}`}
                    >
                      {prod.name}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    {truncatePrincipal(item.userId.toString())}
                  </p>
                  {isRemoved && reason && (
                    <p className="text-xs italic text-muted-foreground mt-1">
                      Reason: {reason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {productsLoading ? (
                    <Skeleton className="h-4 w-10" />
                  ) : prod.unitSplittable ? (
                    <span className="text-sm font-mono text-foreground">
                      {item.quantity} {unitMeasureLabel(prod.unitMeasure)}
                    </span>
                  ) : (
                    <span className="text-sm font-mono text-foreground">
                      {Math.round(item.quantity)} ×{" "}
                      {unitMeasureLabel(prod.unitMeasure)}
                    </span>
                  )}
                  {showRemove && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onRemove(item)}
                      aria-label="Remove item"
                      data-ocid="remove-item-btn"
                      className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 size={13} />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ─── Order form ───────────────────────────────────────────────────────────────

interface OrderFormProps {
  order?: Order | null;
  suppliers: SupplierPublic[];
  onSubmit: (values: OrderFormValues) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

function OrderForm({
  order,
  suppliers,
  onSubmit,
  onCancel,
  isLoading,
}: OrderFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OrderFormValues>({
    defaultValues: {
      supplier_id: order?.supplierId.toString() ?? "",
      description: order?.description ?? "",
      closing_date: order?.closingDate ?? "",
      shipping_cost:
        order?.shippingCost !== undefined ? String(order.shippingCost) : "",
      payment_info: order?.paymentInfo ?? "",
      pickup_info: order?.pickupInfo ?? "",
      more_info_url: order?.moreInfoUrl ?? "",
      coordinator_id: "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {/* Supplier */}
      <div className="form-group">
        <Label htmlFor="ord-supplier" className="form-label">
          Supplier <span className="text-destructive">*</span>
        </Label>
        <select
          id="ord-supplier"
          data-ocid="order-form-supplier"
          className={`form-input ${errors.supplier_id ? "form-input-error" : ""}`}
          {...register("supplier_id", { required: "Supplier is required" })}
        >
          <option value="">Select a supplier…</option>
          {suppliers.map((s) => (
            <option key={s.id.toString()} value={s.id.toString()}>
              {s.name}
            </option>
          ))}
        </select>
        {errors.supplier_id && (
          <p className="form-error">{errors.supplier_id.message}</p>
        )}
      </div>

      {/* Description */}
      <div className="form-group">
        <Label htmlFor="ord-description" className="form-label">
          Description <span className="text-destructive">*</span>
        </Label>
        <Input
          id="ord-description"
          data-ocid="order-form-description"
          placeholder="e.g. Warbro Kvarn September 2026"
          className={`form-input ${errors.description ? "form-input-error" : ""}`}
          {...register("description", { required: "Description is required" })}
        />
        {errors.description && (
          <p className="form-error">{errors.description.message}</p>
        )}
      </div>

      {/* Closing date */}
      <div className="form-group">
        <Label htmlFor="ord-closing-date" className="form-label">
          Closing date <span className="text-destructive">*</span>
        </Label>
        <Input
          id="ord-closing-date"
          type="date"
          data-ocid="order-form-closing-date"
          className={`form-input ${errors.closing_date ? "form-input-error" : ""}`}
          {...register("closing_date", {
            required: "Closing date is required",
          })}
        />
        {errors.closing_date && (
          <p className="form-error">{errors.closing_date.message}</p>
        )}
      </div>

      {/* Shipping cost */}
      <div className="form-group">
        <Label htmlFor="ord-shipping" className="form-label">
          Shipping cost (total){" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Input
          id="ord-shipping"
          type="number"
          step="0.01"
          min="0"
          data-ocid="order-form-shipping-cost"
          placeholder="0.00"
          className="form-input"
          {...register("shipping_cost")}
        />
      </div>

      {/* Payment info */}
      <div className="form-group">
        <Label htmlFor="ord-payment" className="form-label">
          Payment info{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Textarea
          id="ord-payment"
          data-ocid="order-form-payment-info"
          placeholder="Payment instructions for participants…"
          rows={2}
          className="form-input resize-none"
          {...register("payment_info")}
        />
      </div>

      {/* Pickup info */}
      <div className="form-group">
        <Label htmlFor="ord-pickup" className="form-label">
          Pickup info{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Textarea
          id="ord-pickup"
          data-ocid="order-form-pickup-info"
          placeholder="Where and when participants can collect their order…"
          rows={2}
          className="form-input resize-none"
          {...register("pickup_info")}
        />
      </div>

      {/* More info URL */}
      <div className="form-group">
        <Label htmlFor="ord-url" className="form-label">
          More info URL{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Input
          id="ord-url"
          type="url"
          data-ocid="order-form-more-info-url"
          placeholder="https://example.com/order-details"
          className="form-input"
          {...register("more_info_url", {
            validate: (v) => {
              if (!v) return true;
              try {
                new URL(v);
                return true;
              } catch {
                return "Enter a valid URL (include https://)";
              }
            },
          })}
        />
        {errors.more_info_url && (
          <p className="form-error">{errors.more_info_url.message}</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
          data-ocid="order-form-cancel"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
          data-ocid="order-form-submit"
        >
          {isLoading ? "Saving…" : order ? "Save changes" : "Create order"}
        </Button>
      </div>
    </form>
  );
}

// ─── Remove item dialog ───────────────────────────────────────────────────────

function RemoveItemDialog({
  open,
  onClose,
  onConfirm,
  isLoading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  isLoading: boolean;
}) {
  const [reason, setReason] = useState("");

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setReason("");
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-sm" data-ocid="remove-item-dialog">
        <DialogHeader>
          <DialogTitle>Remove item</DialogTitle>
          <DialogDescription>
            This item will be marked as removed but kept for audit history.
            Enter an optional reason.
          </DialogDescription>
        </DialogHeader>
        <div className="form-group">
          <Label htmlFor="remove-reason" className="form-label">
            Reason{" "}
            <span className="text-muted-foreground font-normal">
              (optional)
            </span>
          </Label>
          <Input
            id="remove-reason"
            data-ocid="remove-item-reason"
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
              setReason("");
              onClose();
            }}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              onConfirm(reason);
              setReason("");
            }}
            disabled={isLoading}
            data-ocid="remove-item-confirm-btn"
          >
            {isLoading ? "Removing…" : "Remove item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────

function StatusBadge({ closed }: { closed: boolean }) {
  return closed ? (
    <span className="badge-status bg-muted text-muted-foreground border border-border">
      Closed
    </span>
  ) : (
    <span className="badge-status-primary">Open</span>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function truncatePrincipal(p: string): string {
  if (p.length <= 16) return p;
  return `${p.slice(0, 7)}…${p.slice(-5)}`;
}

// ─── Skeletons & states ───────────────────────────────────────────────────────

function OrdersSkeleton() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 4 }, (_, i) => `sk-${i}`).map((k) => (
        <Skeleton key={k} className="h-14 w-full rounded-lg" />
      ))}
    </div>
  );
}

function OrderDetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-32 w-full rounded-lg" />
      <Skeleton className="h-48 w-full rounded-lg" />
    </div>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 px-4 text-center border border-dashed border-border rounded-lg bg-muted/20"
      data-ocid="orders-empty-state"
    >
      <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
        <ClipboardList size={32} />
      </div>
      <h2 className="text-lg font-semibold text-foreground mb-1">
        No orders yet
      </h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        Create your first group order to start buying together.
      </p>
      <Button
        onClick={onAdd}
        data-ocid="empty-create-order-btn"
        size="lg"
        className="min-h-11"
      >
        <Plus size={16} className="mr-1" />
        Create first group order
      </Button>
    </div>
  );
}

function ErrorState() {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
      data-ocid="orders-error"
    >
      <p className="text-destructive font-medium">Failed to load orders</p>
      <p className="text-sm text-muted-foreground mt-1">
        Please refresh the page and try again.
      </p>
    </div>
  );
}
