import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Package, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { SupplierPublic } from "../../backend";
import { ProductCard } from "../../components/catalog/ProductCard";
import { useProductsList } from "../../hooks/useProducts";
import { useSuppliersList } from "../../hooks/useSuppliers";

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
          <Skeleton className="h-5 w-20" />
        </div>
        <Skeleton className="h-3 w-full" />
        <div className="pt-3 border-t border-border space-y-2">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      </div>
    </div>
  );
}

// ─── Empty / Error states ─────────────────────────────────────────────────────

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div
      className="col-span-full flex flex-col items-center justify-center py-20 text-center"
      data-ocid="catalog-empty"
    >
      <Package size={48} className="text-muted-foreground/30 mb-4" />
      <h3 className="text-base font-semibold text-foreground mb-1">
        {filtered ? "No products match your search" : "No products available"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs">
        {filtered
          ? "Try adjusting your filters or search terms."
          : "There are no available products in the catalog yet."}
      </p>
    </div>
  );
}

function ErrorState() {
  return (
    <div
      className="col-span-full flex flex-col items-center justify-center py-20 text-center"
      data-ocid="catalog-error"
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

export function CatalogPage() {
  const {
    data: products,
    isLoading: productsLoading,
    isError: productsError,
  } = useProductsList();
  const { data: suppliers, isLoading: suppliersLoading } = useSuppliersList();

  const [search, setSearch] = useState("");
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>("all");
  const [selectedGroup, setSelectedGroup] = useState<string>("all");

  const isLoading = productsLoading || suppliersLoading;

  // Build supplier map for quick lookups
  const supplierMap = useMemo<Map<string, SupplierPublic>>(() => {
    const map = new Map<string, SupplierPublic>();
    for (const s of suppliers ?? []) map.set(s.id.toString(), s);
    return map;
  }, [suppliers]);

  // Available product — filter out unavailable
  const availableProducts = useMemo(
    () => (products ?? []).filter((p) => !p.unavailable),
    [products],
  );

  // Derive unique product groups for filter
  const productGroups = useMemo(() => {
    const groups = new Set<string>();
    for (const p of availableProducts) groups.add(p.product_group);
    return Array.from(groups).sort();
  }, [availableProducts]);

  // Filtered products
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableProducts.filter((p) => {
      if (
        selectedSupplierId !== "all" &&
        p.supplier_id.toString() !== selectedSupplierId
      )
        return false;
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
  }, [availableProducts, selectedSupplierId, selectedGroup, search]);

  const isFiltered =
    search.trim().length > 0 ||
    selectedSupplierId !== "all" ||
    selectedGroup !== "all";

  return (
    <div className="min-h-screen bg-background">
      {/* Page header */}
      <div className="bg-card border-b border-border sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-display font-semibold text-foreground">
                Product Catalog
              </h1>
              {!isLoading && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {availableProducts.length} product
                  {availableProducts.length !== 1 ? "s" : ""} available
                </p>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-2 mt-3">
            {/* Search */}
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <Input
                type="search"
                placeholder="Search by name, brand, or article number…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
                data-ocid="catalog-search"
              />
            </div>

            {/* Supplier filter */}
            <select
              value={selectedSupplierId}
              onChange={(e) => setSelectedSupplierId(e.target.value)}
              className="form-input h-9 text-sm w-full sm:w-44 py-0"
              data-ocid="catalog-filter-supplier"
              disabled={suppliersLoading}
            >
              <option value="all">All suppliers</option>
              {(suppliers ?? []).map((s) => (
                <option key={s.id.toString()} value={s.id.toString()}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Group filter */}
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="form-input h-9 text-sm w-full sm:w-44 py-0"
              data-ocid="catalog-filter-group"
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
        </div>
      </div>

      {/* Content */}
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
                <ProductCard
                  key={product.id.toString()}
                  product={product}
                  supplier={supplierMap.get(product.supplier_id.toString())}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
