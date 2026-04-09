import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type { ProductPublic } from "../../backend";
import { ProductForm } from "../../components/admin/ProductForm";
import {
  useCreateProduct,
  useDeleteProduct,
  useProductsList,
  useUpdateProduct,
} from "../../hooks/useProducts";
import { useSuppliersList } from "../../hooks/useSuppliers";
import type { ProductFormData } from "../../types";

type DrawerMode = "create" | "edit" | null;

function toCreateInput(data: ProductFormData) {
  return {
    supplier_id: BigInt(data.supplier_id),
    article_number: data.article_number.trim(),
    name: data.name.trim(),
    brand: data.brand.trim() || undefined,
    product_group: data.product_group.trim(),
    units_per_package: BigInt(Number.parseInt(data.units_per_package, 10)),
    unit_splittable: data.unit_splittable,
    unit_volume_weight: Number.parseFloat(data.unit_volume_weight),
    unit_measure: data.unit_measure,
    price_per_unit_excl_tax: Number.parseFloat(data.price_per_unit_excl_tax),
    tax_rate: Number.parseFloat(data.tax_rate) / 100,
    product_url: data.product_url.trim() || undefined,
    image_url: data.image_url.trim() || undefined,
    unavailable: data.unavailable,
  };
}

function toUpdateInput(data: ProductFormData) {
  const { supplier_id: _supplierId, ...rest } = toCreateInput(data);
  return rest;
}

export function ProductsPage() {
  const { data: products = [], isLoading, isError } = useProductsList();
  const { data: suppliers = [] } = useSuppliersList();
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const [drawerMode, setDrawerMode] = useState<DrawerMode>(null);
  const [editTarget, setEditTarget] = useState<ProductPublic | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductPublic | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [supplierFilter, setSupplierFilter] = useState("");

  const supplierMap = useMemo(
    () => new Map(suppliers.map((s) => [s.id.toString(), s.name])),
    [suppliers],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return products.filter((p) => {
      const matchesSupplier = supplierFilter
        ? p.supplier_id.toString() === supplierFilter
        : true;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.article_number.toLowerCase().includes(q) ||
        (p.brand ?? "").toLowerCase().includes(q);
      return matchesSupplier && matchesSearch;
    });
  }, [products, search, supplierFilter]);

  function openCreate() {
    setEditTarget(null);
    setSubmitError(null);
    setDrawerMode("create");
  }

  function openEdit(product: ProductPublic) {
    setEditTarget(product);
    setSubmitError(null);
    setDrawerMode("edit");
  }

  function closeDrawer() {
    setDrawerMode(null);
    setEditTarget(null);
    setSubmitError(null);
  }

  async function handleSubmit(data: ProductFormData) {
    setSubmitError(null);
    try {
      if (drawerMode === "create") {
        await createMutation.mutateAsync(toCreateInput(data));
        toast.success("Product created");
      } else if (drawerMode === "edit" && editTarget) {
        await updateMutation.mutateAsync({
          id: editTarget.id,
          input: toUpdateInput(data),
        });
        toast.success("Product updated");
      }
      closeDrawer();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setSubmitError(msg);
      toast.error(msg);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync({
        id: deleteTarget.id,
        supplierId: deleteTarget.supplier_id,
      });
      toast.success("Product deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeleteTarget(null);
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="min-h-screen bg-background">
      {/* Page header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Package size={20} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground font-display">
                Products
              </h1>
              <p className="text-xs text-muted-foreground">
                {products.length} product{products.length !== 1 ? "s" : ""}{" "}
                total
              </p>
            </div>
          </div>
          <Button
            onClick={openCreate}
            className="gap-2 w-full sm:w-auto min-h-11"
            data-ocid="products-create-btn"
          >
            <Plus size={16} />
            Add Product
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <Input
              placeholder="Search name, article number, brand…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-8"
              data-ocid="products-search"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors duration-200"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <select
            value={supplierFilter}
            onChange={(e) => setSupplierFilter(e.target.value)}
            className="form-input sm:w-52"
            data-ocid="products-filter-supplier"
          >
            <option value="">All suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id.toString()} value={s.id.toString()}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {isLoading && (
          <div className="space-y-2" data-ocid="products-loading">
            {(["s1", "s2", "s3", "s4", "s5"] as const).map((k) => (
              <Skeleton key={k} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        )}

        {isError && (
          <div
            className="flex items-center gap-3 bg-destructive/10 border border-destructive/20 text-destructive rounded-lg px-4 py-3 text-sm"
            data-ocid="products-error"
          >
            <AlertTriangle size={16} className="shrink-0" />
            Failed to load products. Please try again.
          </div>
        )}

        {!isLoading && !isError && filtered.length === 0 && (
          <div
            className="flex flex-col items-center justify-center py-20 text-center"
            data-ocid="products-empty"
          >
            <div className="p-4 rounded-full bg-muted mb-4">
              <Package size={32} className="text-muted-foreground" />
            </div>
            <h2 className="text-base font-semibold text-foreground mb-1">
              {products.length === 0
                ? "No products yet"
                : "No matching products"}
            </h2>
            <p className="text-sm text-muted-foreground mb-4 max-w-xs">
              {products.length === 0
                ? "Add your first product to the catalog."
                : "Try adjusting your search or supplier filter."}
            </p>
            {products.length === 0 && (
              <Button onClick={openCreate} className="gap-2 min-h-11" size="lg">
                <Plus size={15} />
                Add your first product
              </Button>
            )}
          </div>
        )}

        {!isLoading && !isError && filtered.length > 0 && (
          <>
            {/* Desktop table */}
            <div className="hidden md:block rounded-lg overflow-hidden border border-border">
              <table className="w-full table-compact">
                <thead>
                  <tr className="bg-muted/40 border-b border-border text-left">
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Article #
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Name / Brand
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Group
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Supplier
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide text-right">
                      Price incl. tax
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                      Status
                    </th>
                    <th className="px-4 py-3 w-20" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {filtered.map((product) => (
                    <tr
                      key={product.id.toString()}
                      className="table-row-hover"
                      data-ocid="product-row"
                    >
                      <td className="px-4 py-3">
                        <span className="table-cell-mono text-muted-foreground">
                          {product.article_number}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground text-sm truncate max-w-[200px]">
                          {product.name}
                        </p>
                        {product.brand && (
                          <p className="text-xs text-muted-foreground">
                            {product.brand}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-muted-foreground">
                          {product.product_group}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-sm text-foreground">
                          {supplierMap.get(product.supplier_id.toString()) ??
                            "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-semibold text-sm text-foreground tabular-nums">
                          {product.price_per_unit_incl_tax.toFixed(2)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {product.unavailable ? (
                          <Badge
                            variant="secondary"
                            className="badge-status-destructive text-xs"
                          >
                            Unavailable
                          </Badge>
                        ) : (
                          <Badge
                            variant="secondary"
                            className="badge-status-primary text-xs"
                          >
                            Available
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            type="button"
                            onClick={() => openEdit(product)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-200"
                            aria-label="Edit product"
                            data-ocid="product-edit-btn"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(product)}
                            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors duration-200"
                            aria-label="Delete product"
                            data-ocid="product-delete-btn"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden space-y-3">
              {filtered.map((product) => (
                <div
                  key={product.id.toString()}
                  className="bg-card border border-border rounded-lg p-4"
                  data-ocid="product-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground text-sm truncate">
                        {product.name}
                      </p>
                      {product.brand && (
                        <p className="text-xs text-muted-foreground">
                          {product.brand}
                        </p>
                      )}
                      <p className="table-cell-mono text-muted-foreground mt-1">
                        {product.article_number}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(product)}
                        className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-200"
                        aria-label="Edit product"
                        data-ocid="product-edit-btn"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(product)}
                        className="p-2 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors duration-200"
                        aria-label="Delete product"
                        data-ocid="product-delete-btn"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {supplierMap.get(product.supplier_id.toString()) ?? "—"}
                    </span>
                    <span>{product.product_group}</span>
                    <span className="font-semibold text-foreground tabular-nums">
                      {product.price_per_unit_incl_tax.toFixed(2)} incl. tax
                    </span>
                    {product.unavailable ? (
                      <Badge
                        variant="secondary"
                        className="badge-status-destructive text-xs"
                      >
                        Unavailable
                      </Badge>
                    ) : (
                      <Badge
                        variant="secondary"
                        className="badge-status-primary text-xs"
                      >
                        Available
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Slide-over drawer */}
      {drawerMode !== null && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          data-ocid="product-drawer"
        >
          <div
            className="absolute inset-0 bg-foreground/30 backdrop-blur-sm"
            onClick={closeDrawer}
            onKeyDown={(e) => e.key === "Escape" && closeDrawer()}
            role="presentation"
          />
          <div className="relative z-10 bg-card border-l border-border w-full sm:max-w-xl flex flex-col shadow-elevated overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-muted/30">
              <h2 className="text-base font-semibold text-foreground font-display">
                {drawerMode === "create" ? "Add Product" : "Edit Product"}
              </h2>
              <button
                type="button"
                onClick={closeDrawer}
                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors duration-200"
                aria-label="Close"
                data-ocid="product-drawer-close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <ProductForm
                initialData={editTarget}
                suppliers={suppliers}
                onSubmit={handleSubmit}
                onCancel={closeDrawer}
                isSubmitting={isSubmitting}
                submitError={submitError}
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent data-ocid="product-delete-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              <strong>{deleteTarget?.name}</strong> (
              {deleteTarget?.article_number}) will be permanently removed. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="product-delete-cancel">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-ocid="product-delete-confirm"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
