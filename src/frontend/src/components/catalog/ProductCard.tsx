import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ExternalLink,
  Package,
  Sigma,
  SplitSquareHorizontal,
} from "lucide-react";
import type { ProductPublic, SupplierPublic } from "../../backend";
import { UnitMeasure } from "../../backend";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(value: number): string {
  return value.toLocaleString("sv-SE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function unitMeasureLabel(measure: UnitMeasure): string {
  const labels: Record<UnitMeasure, string> = {
    [UnitMeasure.pcs]: "pcs",
    [UnitMeasure.kg]: "kg",
    [UnitMeasure.g]: "g",
    [UnitMeasure.l]: "L",
    [UnitMeasure.cl]: "cl",
    [UnitMeasure.ml]: "ml",
  };
  return labels[measure] ?? measure;
}

// ─── Component ────────────────────────────────────────────────────────────────

interface ProductCardProps {
  product: ProductPublic;
  supplier?: SupplierPublic;
}

export function ProductCard({ product, supplier }: ProductCardProps) {
  const unitsPerPkg = Number(product.units_per_package);
  const hasPackagePrice = unitsPerPkg > 1;
  const measureLabel = unitMeasureLabel(product.unit_measure);

  return (
    <article
      className="catalog-card catalog-card-hover flex flex-col"
      data-ocid={`product-card-${product.id}`}
    >
      {/* Image or placeholder */}
      <div className="relative h-36 bg-muted/40 flex items-center justify-center overflow-hidden">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <Package size={40} className="text-muted-foreground/30" />
        )}

        {/* Product group badge — top-left */}
        <span className="absolute top-2 left-2 badge-status-primary text-[10px] uppercase tracking-wide">
          {product.product_group}
        </span>

        {/* Splittable badge — top-right */}
        {product.unit_splittable && (
          <span
            className="absolute top-2 right-2 badge-status bg-accent/15 text-accent border border-accent/25 text-[10px]"
            title="Units can be split between buyers"
          >
            <SplitSquareHorizontal size={10} />
            Splittable
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-4 gap-3">
        {/* Name + brand */}
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground leading-tight line-clamp-2">
            {product.name}
          </h3>
          {product.brand && (
            <p className="text-xs text-muted-foreground mt-0.5">
              {product.brand}
            </p>
          )}
        </div>

        {/* Meta row */}
        <div className="flex flex-wrap gap-1.5 items-center">
          {/* Article number */}
          <Badge variant="outline" className="table-cell-mono text-[10px] py-0">
            #{product.article_number}
          </Badge>

          {/* Supplier */}
          {supplier && (
            <Badge variant="secondary" className="text-[10px] py-0">
              {supplier.name}
            </Badge>
          )}
        </div>

        {/* Package info */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Package size={12} />
            {unitsPerPkg} {unitsPerPkg === 1 ? "unit" : "units"} / pkg
          </span>
          <span className="flex items-center gap-1">
            <Sigma size={12} />
            {product.unit_volume_weight} {measureLabel} / unit
          </span>
        </div>

        {/* Pricing */}
        <div className={cn("price-stack border-t border-border pt-3 mt-auto")}>
          {/* Primary price */}
          <div>
            <p className="price-label">Price / unit (incl. tax)</p>
            <p className="price-value">
              {formatPrice(product.price_per_unit_incl_tax)} kr
            </p>
          </div>

          {/* Package price — only when pack > 1 */}
          {hasPackagePrice && (
            <div>
              <p className="price-label">
                Price / package ({unitsPerPkg} units)
              </p>
              <p className="text-sm font-medium text-foreground">
                {formatPrice(product.price_per_package_incl_tax)} kr
              </p>
            </div>
          )}

          {/* Comparison price — clearly labeled */}
          <div>
            <p className="price-label">Comparison price (incl. tax)</p>
            <p className="text-sm font-medium text-muted-foreground">
              {formatPrice(product.comparison_price_incl_tax)} kr /{" "}
              {measureLabel}
            </p>
          </div>

          {/* Tax note */}
          <p className="text-[10px] text-muted-foreground/70">
            Excl. tax: {formatPrice(product.price_per_unit_excl_tax)} kr/unit
            {hasPackagePrice &&
              ` · ${formatPrice(product.price_per_package_excl_tax)} kr/pkg`}
            {" · "}VAT {Math.round(product.tax_rate * 100)}%
          </p>
        </div>

        {/* External link */}
        {product.product_url && (
          <a
            href={product.product_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs text-primary hover:underline mt-1"
            data-ocid={`product-link-${product.id}`}
          >
            <ExternalLink size={12} />
            View product page
          </a>
        )}
      </div>
    </article>
  );
}
