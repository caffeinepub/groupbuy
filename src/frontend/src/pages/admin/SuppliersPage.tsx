import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type {
  CreateSupplierInput,
  SupplierPublic,
  UpdateSupplierInput,
} from "../../backend.d";
import { SupplierForm } from "../../components/admin/SupplierForm";
import {
  useCreateSupplier,
  useDeleteSupplier,
  useSuppliersList,
  useUpdateSupplier,
} from "../../hooks/useSuppliers";

type ModalState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; supplier: SupplierPublic }
  | { mode: "delete"; supplier: SupplierPublic };

export function SuppliersPage() {
  const { data: suppliers, isLoading, isError } = useSuppliersList();
  const createMutation = useCreateSupplier();
  const updateMutation = useUpdateSupplier();
  const deleteMutation = useDeleteSupplier();

  const [modal, setModal] = useState<ModalState>({ mode: "closed" });

  const closeModal = () => setModal({ mode: "closed" });

  // ── Create ──────────────────────────────────────────────────────────────────
  const handleCreate = async (
    data: CreateSupplierInput | UpdateSupplierInput,
  ) => {
    try {
      await createMutation.mutateAsync(data as CreateSupplierInput);
      toast.success("Supplier added");
      closeModal();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to add supplier",
      );
    }
  };

  // ── Update ──────────────────────────────────────────────────────────────────
  const handleUpdate = async (
    data: CreateSupplierInput | UpdateSupplierInput,
  ) => {
    if (modal.mode !== "edit") return;
    try {
      await updateMutation.mutateAsync({
        id: modal.supplier.id,
        input: data as UpdateSupplierInput,
      });
      toast.success("Supplier updated");
      closeModal();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update supplier",
      );
    }
  };

  // ── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (modal.mode !== "delete") return;
    try {
      await deleteMutation.mutateAsync(modal.supplier.id);
      toast.success("Supplier deleted");
      closeModal();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete supplier",
      );
    }
  };

  const isMutating =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* ── Page header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
            <Building2 size={20} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-display font-semibold text-foreground">
              Suppliers
            </h1>
            <p className="text-sm text-muted-foreground hidden sm:block">
              Manage producers and distributors your community buys from
            </p>
          </div>
        </div>
        <Button
          onClick={() => setModal({ mode: "create" })}
          data-ocid="add-supplier-btn"
          className="shrink-0"
        >
          <Plus size={16} />
          <span className="hidden sm:inline ml-1">Add supplier</span>
          <span className="sm:hidden ml-1">Add</span>
        </Button>
      </div>

      {/* ── Content ───────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <SuppliersSkeleton />
      ) : isError ? (
        <ErrorState />
      ) : !suppliers || suppliers.length === 0 ? (
        <EmptyState onAdd={() => setModal({ mode: "create" })} />
      ) : (
        <SupplierTable
          suppliers={suppliers}
          onEdit={(s) => setModal({ mode: "edit", supplier: s })}
          onDelete={(s) => setModal({ mode: "delete", supplier: s })}
        />
      )}

      {/* ── Create / Edit modal ───────────────────────────────────────────────── */}
      <Dialog
        open={modal.mode === "create" || modal.mode === "edit"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent className="sm:max-w-lg" data-ocid="supplier-dialog">
          <DialogHeader>
            <DialogTitle>
              {modal.mode === "edit" ? "Edit supplier" : "Add supplier"}
            </DialogTitle>
            <DialogDescription>
              {modal.mode === "edit"
                ? "Update the supplier's details below."
                : "Fill in the details for the new supplier."}
            </DialogDescription>
          </DialogHeader>
          <SupplierForm
            supplier={modal.mode === "edit" ? modal.supplier : null}
            onSubmit={modal.mode === "edit" ? handleUpdate : handleCreate}
            onCancel={closeModal}
            isLoading={isMutating}
          />
        </DialogContent>
      </Dialog>

      {/* ── Delete confirm modal ──────────────────────────────────────────────── */}
      <Dialog
        open={modal.mode === "delete"}
        onOpenChange={(open) => {
          if (!open) closeModal();
        }}
      >
        <DialogContent
          className="sm:max-w-sm"
          data-ocid="delete-supplier-dialog"
        >
          <DialogHeader>
            <DialogTitle>Delete supplier</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>
                {modal.mode === "delete" ? modal.supplier.name : ""}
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
    </div>
  );
}

// ─── Supplier table (desktop) + card stack (mobile) ──────────────────────────

interface SupplierTableProps {
  suppliers: SupplierPublic[];
  onEdit: (s: SupplierPublic) => void;
  onDelete: (s: SupplierPublic) => void;
}

function SupplierTable({ suppliers, onEdit, onDelete }: SupplierTableProps) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block rounded-lg border border-border overflow-hidden">
        <table className="w-full table-compact">
          <thead className="bg-muted/40 border-b border-border">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Supplier
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Website
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Order terms
              </th>
              <th className="px-4 py-3 w-24" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {suppliers.map((s) => (
              <tr
                key={s.id.toString()}
                className="table-row-hover"
                data-ocid="supplier-row"
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {s.name}
                </td>
                <td className="px-4 py-3">
                  {s.website ? (
                    <a
                      href={s.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline text-sm transition-colors duration-200"
                      data-ocid="supplier-website-link"
                    >
                      {new URL(s.website).hostname}
                      <ExternalLink size={12} />
                    </a>
                  ) : (
                    <span className="text-muted-foreground text-sm">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground max-w-xs">
                  {s.order_terms ? (
                    <span className="line-clamp-2">{s.order_terms}</span>
                  ) : (
                    <span>—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-1 justify-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onEdit(s)}
                      aria-label={`Edit ${s.name}`}
                      data-ocid="edit-supplier-btn"
                      className="h-8 w-8 transition-colors duration-200"
                    >
                      <Pencil size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(s)}
                      aria-label={`Delete ${s.name}`}
                      data-ocid="delete-supplier-btn"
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
      <div className="md:hidden space-y-3" data-ocid="suppliers-card-list">
        {suppliers.map((s) => (
          <div
            key={s.id.toString()}
            className="bg-card border border-border rounded-lg p-4 space-y-3"
            data-ocid="supplier-card"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-foreground truncate">
                  {s.name}
                </p>
                {s.website && (
                  <a
                    href={s.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary text-xs mt-0.5 hover:underline"
                    data-ocid="supplier-website-link"
                  >
                    {new URL(s.website).hostname}
                    <ExternalLink size={10} />
                  </a>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onEdit(s)}
                  aria-label={`Edit ${s.name}`}
                  data-ocid="edit-supplier-btn"
                  className="h-8 w-8 transition-colors duration-200"
                >
                  <Pencil size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onDelete(s)}
                  aria-label={`Delete ${s.name}`}
                  data-ocid="delete-supplier-btn"
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10 transition-colors duration-200"
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
            {s.order_terms && (
              <p className="text-xs text-muted-foreground line-clamp-3 border-t border-border pt-2">
                {s.order_terms}
              </p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

// ─── Empty state ─────────────────────────────────────────────────────────────

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 px-4 text-center border border-dashed border-border rounded-lg bg-muted/20"
      data-ocid="suppliers-empty-state"
    >
      <div className="p-4 rounded-full bg-primary/10 text-primary mb-4">
        <Building2 size={32} />
      </div>
      <h2 className="text-lg font-semibold text-foreground mb-1">
        No suppliers yet
      </h2>
      <p className="text-sm text-muted-foreground mb-6 max-w-xs">
        Add your first supplier to get started.
      </p>
      <Button
        onClick={onAdd}
        data-ocid="empty-add-supplier-btn"
        size="lg"
        className="min-h-11"
      >
        <Plus size={16} className="mr-1" />
        Add your first supplier
      </Button>
    </div>
  );
}

// ─── Loading skeleton ─────────────────────────────────────────────────────────

function SuppliersSkeleton() {
  return (
    <div className="space-y-2">
      {(["s1", "s2", "s3", "s4"] as const).map((key) => (
        <Skeleton key={key} className="h-14 w-full rounded-lg" />
      ))}
    </div>
  );
}

// ─── Error state ─────────────────────────────────────────────────────────────

function ErrorState() {
  return (
    <div
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
      data-ocid="suppliers-error"
    >
      <p className="text-destructive font-medium">Failed to load suppliers</p>
      <p className="text-sm text-muted-foreground mt-1">
        Please refresh the page and try again.
      </p>
    </div>
  );
}
