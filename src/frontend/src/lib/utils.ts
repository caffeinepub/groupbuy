import type { ClassValue } from "clsx";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

// ─── Date formatting ──────────────────────────────────────────────────────────

/**
 * Format an ISO date string (e.g. "2026-09-01") to a human-readable date
 * like "Sep 1, 2026".
 */
export function formatOrderDate(isoDate: string): string {
  if (!isoDate) return "";
  const [year, month, day] = isoDate.split("-").map(Number.parseInt);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

// ─── Candid optional helpers ──────────────────────────────────────────────────

/**
 * Unwrap a Candid optional `[] | [T]` to `T | undefined`.
 */
export function extractOptional<T>(opt: [] | [T]): T | undefined {
  return opt.length > 0 ? opt[0] : undefined;
}

/**
 * Wrap a value for Candid optional `[] | [T]`.
 */
export function toOptional<T>(val: T | undefined | null): [] | [T] {
  return val !== undefined && val !== null ? [val] : [];
}

// ─── Currency formatting ──────────────────────────────────────────────────────

/**
 * Format a number as a currency string with exactly 2 decimal places.
 * e.g. 12.5 → "12.50"
 */
export function formatCurrency(amount: number): string {
  return amount.toFixed(2);
}

// ─── Product quantity & pricing helpers ──────────────────────────────────────
//
// These helpers encode the two distinct ordering cases:
//
//  CASE 1 — Non-splittable (unit_splittable = false)
//    quantity stored = physical units (whole numbers)
//    e.g. 2 bottles, 3 bags
//
//  CASE 2 — Splittable (unit_splittable = true, units_per_package always = 1)
//    quantity stored = native measure amount (kg, L, etc.)
//    e.g. 2 means "2 kg", NOT "2 units"
//    line total = (quantity / unit_volume_weight) × price_per_unit_incl_tax

interface ProductLike {
  unit_splittable: boolean;
  unit_volume_weight: number;
  unit_measure: string;
  price_per_unit_incl_tax: number;
  units_per_package: bigint | number;
}

/**
 * Return the unit measure label as a short string.
 * Accepts the raw string value from the UnitMeasure enum.
 */
export function unitMeasureLabel(measure: string): string {
  const labels: Record<string, string> = {
    pcs: "pcs",
    kg: "kg",
    g: "g",
    l: "L",
    cl: "cl",
    ml: "ml",
  };
  return labels[measure] ?? measure;
}

/**
 * Compute the correct line total for an order item.
 *
 * Splittable: quantity is in native measure (kg/L).
 *   line total = (quantity / unit_volume_weight) × price_per_unit_incl_tax
 *
 * Non-splittable: quantity is physical units.
 *   line total = quantity × price_per_unit_incl_tax
 */
export function computeLineTotal(
  quantity: number,
  product: ProductLike,
): number {
  if (product.unit_splittable) {
    const fraction = quantity / product.unit_volume_weight;
    return Math.round(fraction * product.price_per_unit_incl_tax * 100) / 100;
  }
  return Math.round(quantity * product.price_per_unit_incl_tax * 100) / 100;
}

/**
 * Format a stored quantity for display.
 *
 * Splittable: "2 kg" (quantity IS already the native measure)
 * Non-splittable: "2 units" or "3 bottles" using the unit_measure
 */
export function formatQuantityDisplay(
  quantity: number,
  product: ProductLike,
): string {
  const measure = unitMeasureLabel(product.unit_measure);
  if (product.unit_splittable) {
    const qty =
      quantity % 1 === 0
        ? quantity.toString()
        : quantity.toFixed(2).replace(/\.?0+$/, "");
    return `${qty} ${measure}`;
  }
  const qty = Math.round(quantity).toString();
  return `${qty} ${measure === "pcs" ? "pcs" : `× ${measure}`}`;
}

/**
 * Get the input label for the quantity field.
 *
 * Splittable: "How many kg?" (native measure)
 * Non-splittable: "How many units?"
 */
export function getQuantityInputLabel(product: ProductLike): string {
  if (product.unit_splittable) {
    return `How many ${unitMeasureLabel(product.unit_measure)}?`;
  }
  return "How many units?";
}

/**
 * Get the input step for the quantity field.
 * Splittable products use 0.1 for kg/L type measures, 1 for pcs.
 * Non-splittable always use 1 (whole units only).
 */
export function getQuantityStep(product: ProductLike): number {
  if (!product.unit_splittable) return 1;
  const measure = product.unit_measure;
  if (measure === "pcs") return 1;
  return 0.1;
}

/**
 * Get helper text for the quantity input.
 *
 * Splittable: "1 unit = 20 kg | Max per order: 20 kg"
 * Non-splittable, multi-unit package: "Each unit is 1 L · 6 units per package"
 * Non-splittable, single unit: "Each unit is 5 kg"
 */
export function getQuantityHelperText(product: ProductLike): string {
  const measure = unitMeasureLabel(product.unit_measure);
  const unitsPerPkg = Number(product.units_per_package);

  if (product.unit_splittable) {
    return `1 unit = ${product.unit_volume_weight} ${measure} · Max: ${product.unit_volume_weight} ${measure} per order`;
  }
  if (unitsPerPkg > 1) {
    return `Each unit is ${product.unit_volume_weight} ${measure} · ${unitsPerPkg} units per package`;
  }
  return `Each unit is ${product.unit_volume_weight} ${measure}`;
}

// ─── Splittable aggregation helpers ──────────────────────────────────────────
//
// For splittable products, the backend stores totalUnitsOrdered in native
// measure (kg/L). To compute packages_to_order and units_missing correctly,
// the frontend must convert to effective units first:
//   effectiveUnits = totalUnitsOrdered / unit_volume_weight

/**
 * Compute effective units from a stored quantity, accounting for splittable
 * products where the stored value is in native measure (kg/L), not units.
 *
 * Non-splittable: effectiveUnits = quantity (physical units)
 * Splittable:     effectiveUnits = quantity / unit_volume_weight
 */
export function toEffectiveUnits(
  quantity: number,
  product: ProductLike,
): number {
  if (product.unit_splittable) {
    return product.unit_volume_weight > 0
      ? quantity / product.unit_volume_weight
      : 0;
  }
  return quantity;
}

/**
 * Compute packages_to_order for display, using effective units.
 */
export function computePackagesToOrder(
  totalUnitsOrdered: number,
  product: ProductLike,
): number {
  const effective = toEffectiveUnits(totalUnitsOrdered, product);
  const unitsPerPkg = Number(product.units_per_package);
  if (unitsPerPkg <= 0) return 0;
  return Math.ceil(effective / unitsPerPkg);
}

/**
 * Compute units_missing_for_full_package for display, using effective units.
 * For splittable products, returns the missing amount in native measure (kg/L).
 */
export function computeUnitsMissing(
  totalUnitsOrdered: number,
  product: ProductLike,
): number {
  const effective = toEffectiveUnits(totalUnitsOrdered, product);
  const unitsPerPkg = Number(product.units_per_package);
  if (unitsPerPkg <= 0) return 0;

  const rawMissing = (unitsPerPkg - (effective % unitsPerPkg)) % unitsPerPkg;

  if (product.unit_splittable) {
    // Convert back to native measure (kg/L) for display
    return Math.round(rawMissing * product.unit_volume_weight * 100) / 100;
  }
  return rawMissing;
}
