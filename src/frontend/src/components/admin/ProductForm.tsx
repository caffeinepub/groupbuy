import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useEffect, useMemo, useState } from "react";
import type { ProductPublic, SupplierPublic } from "../../backend";
import { UnitMeasure } from "../../backend";
import type { ProductFormData } from "../../types";

interface ProductFormProps {
  initialData?: ProductPublic | null;
  suppliers: SupplierPublic[];
  onSubmit: (data: ProductFormData) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  submitError?: string | null;
}

const UNIT_MEASURES = [
  UnitMeasure.pcs,
  UnitMeasure.kg,
  UnitMeasure.g,
  UnitMeasure.l,
  UnitMeasure.ml,
  UnitMeasure.cl,
] as const;

const EMPTY: ProductFormData = {
  supplier_id: "",
  article_number: "",
  name: "",
  brand: "",
  product_group: "",
  units_per_package: "1",
  unit_splittable: false,
  unit_volume_weight: "",
  unit_measure: UnitMeasure.pcs,
  price_per_unit_excl_tax: "",
  tax_rate: "",
  product_url: "",
  image_url: "",
  unavailable: false,
};

function toFormData(p: ProductPublic): ProductFormData {
  return {
    supplier_id: p.supplier_id.toString(),
    article_number: p.article_number,
    name: p.name,
    brand: p.brand ?? "",
    product_group: p.product_group,
    units_per_package: p.units_per_package.toString(),
    unit_splittable: p.unit_splittable,
    unit_volume_weight: p.unit_volume_weight.toString(),
    unit_measure: p.unit_measure,
    price_per_unit_excl_tax: p.price_per_unit_excl_tax.toString(),
    tax_rate: (p.tax_rate * 100).toString(),
    product_url: p.product_url ?? "",
    image_url: p.image_url ?? "",
    unavailable: p.unavailable,
  };
}

interface ComputedPricing {
  price_per_package_excl_tax: number | null;
  price_per_unit_incl_tax: number | null;
  price_per_package_incl_tax: number | null;
  comparison_price_incl_tax: number | null;
}

function computePricing(
  priceExcl: string,
  taxRatePct: string,
  unitsPerPkg: string,
  volumeWeight: string,
): ComputedPricing {
  const p = Number.parseFloat(priceExcl);
  const t = Number.parseFloat(taxRatePct) / 100;
  const u = Number.parseInt(unitsPerPkg, 10);
  const v = Number.parseFloat(volumeWeight);

  if (Number.isNaN(p) || Number.isNaN(t))
    return {
      price_per_package_excl_tax: null,
      price_per_unit_incl_tax: null,
      price_per_package_incl_tax: null,
      comparison_price_incl_tax: null,
    };

  const ppuIncl = p * (1 + t);
  const pppExcl = !Number.isNaN(u) && u > 0 ? p * u : null;
  const pppIncl = pppExcl !== null ? pppExcl * (1 + t) : null;
  const compPrice = !Number.isNaN(v) && v > 0 ? ppuIncl / v : null;

  return {
    price_per_package_excl_tax: pppExcl,
    price_per_unit_incl_tax: ppuIncl,
    price_per_package_incl_tax: pppIncl,
    comparison_price_incl_tax: compPrice,
  };
}

function fmt(n: number | null, decimals = 2) {
  if (n === null) return "—";
  return n.toFixed(decimals);
}

export function ProductForm({
  initialData,
  suppliers,
  onSubmit,
  onCancel,
  isSubmitting,
  submitError,
}: ProductFormProps) {
  const [form, setForm] = useState<ProductFormData>(() =>
    initialData ? toFormData(initialData) : EMPTY,
  );
  const [errors, setErrors] = useState<
    Partial<Record<keyof ProductFormData, string>>
  >({});
  const [touched, setTouched] = useState<
    Partial<Record<keyof ProductFormData, boolean>>
  >({});

  useEffect(() => {
    setForm(initialData ? toFormData(initialData) : EMPTY);
    setErrors({});
    setTouched({});
  }, [initialData]);

  const computed = useMemo(
    () =>
      computePricing(
        form.price_per_unit_excl_tax,
        form.tax_rate,
        form.units_per_package,
        form.unit_volume_weight,
      ),
    [
      form.price_per_unit_excl_tax,
      form.tax_rate,
      form.units_per_package,
      form.unit_volume_weight,
    ],
  );

  function set<K extends keyof ProductFormData>(
    key: K,
    value: ProductFormData[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setTouched((prev) => ({ ...prev, [key]: true }));
    // Clear individual field error on change
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const e: Partial<Record<keyof ProductFormData, string>> = {};
    if (!form.supplier_id) e.supplier_id = "Supplier is required";
    if (!form.article_number.trim())
      e.article_number = "Article number is required";
    if (!form.name.trim()) e.name = "Name is required";
    if (!form.product_group.trim())
      e.product_group = "Product group is required";
    const upp = Number.parseInt(form.units_per_package, 10);
    if (!form.units_per_package || Number.isNaN(upp) || upp < 1)
      e.units_per_package = "Must be a whole number ≥ 1";
    if (form.unit_splittable && upp !== 1)
      e.unit_splittable =
        "Unit splittable may only be true when units per package = 1";
    const vw = Number.parseFloat(form.unit_volume_weight);
    if (!form.unit_volume_weight || Number.isNaN(vw) || vw <= 0)
      e.unit_volume_weight = "Must be a positive number";
    const price = Number.parseFloat(form.price_per_unit_excl_tax);
    if (!form.price_per_unit_excl_tax || Number.isNaN(price) || price < 0)
      e.price_per_unit_excl_tax = "Must be a non-negative number";
    const tax = Number.parseFloat(form.tax_rate);
    if (!form.tax_rate || Number.isNaN(tax) || tax < 0 || tax > 100)
      e.tax_rate = "Must be between 0 and 100";
    setErrors(e);
    setTouched(
      Object.fromEntries(Object.keys(form).map((k) => [k, true])) as Record<
        keyof ProductFormData,
        boolean
      >,
    );
    return Object.keys(e).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (validate()) {
      onSubmit(form);
    }
  }

  function fieldError(key: keyof ProductFormData) {
    return touched[key] ? errors[key] : undefined;
  }

  const splittableDisabled = Number.parseInt(form.units_per_package, 10) !== 1;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Supplier */}
      <div className="form-group">
        <Label htmlFor="supplier_id" className="form-label">
          Supplier <span className="text-destructive">*</span>
        </Label>
        <select
          id="supplier_id"
          value={form.supplier_id}
          onChange={(e) => set("supplier_id", e.target.value)}
          className={`form-input${fieldError("supplier_id") ? " form-input-error" : ""}`}
          data-ocid="product-form-supplier"
        >
          <option value="">Select a supplier…</option>
          {suppliers.map((s) => (
            <option key={s.id.toString()} value={s.id.toString()}>
              {s.name}
            </option>
          ))}
        </select>
        {fieldError("supplier_id") && (
          <p className="form-error">{fieldError("supplier_id")}</p>
        )}
      </div>

      {/* Core identity */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="form-group">
          <Label htmlFor="article_number" className="form-label">
            Article Number <span className="text-destructive">*</span>
          </Label>
          <Input
            id="article_number"
            value={form.article_number}
            onChange={(e) => set("article_number", e.target.value)}
            placeholder="e.g. WK-1234"
            className={
              fieldError("article_number")
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }
            data-ocid="product-form-article-number"
          />
          {fieldError("article_number") && (
            <p className="form-error">{fieldError("article_number")}</p>
          )}
        </div>

        <div className="form-group">
          <Label htmlFor="name" className="form-label">
            Product Name <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="e.g. Organic Whole Wheat Flour"
            className={
              fieldError("name")
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }
            data-ocid="product-form-name"
          />
          {fieldError("name") && (
            <p className="form-error">{fieldError("name")}</p>
          )}
        </div>

        <div className="form-group">
          <Label htmlFor="brand" className="form-label">
            Brand
          </Label>
          <Input
            id="brand"
            value={form.brand}
            onChange={(e) => set("brand", e.target.value)}
            placeholder="e.g. Warbro Kvarn"
            data-ocid="product-form-brand"
          />
        </div>

        <div className="form-group">
          <Label htmlFor="product_group" className="form-label">
            Product Group <span className="text-destructive">*</span>
          </Label>
          <Input
            id="product_group"
            value={form.product_group}
            onChange={(e) => set("product_group", e.target.value)}
            placeholder="e.g. Flour & Grains"
            className={
              fieldError("product_group")
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }
            data-ocid="product-form-product-group"
          />
          {fieldError("product_group") && (
            <p className="form-error">{fieldError("product_group")}</p>
          )}
        </div>
      </div>

      {/* Packaging */}
      <div className="border border-border rounded-lg p-4 space-y-4 bg-muted/20">
        <p className="text-sm font-semibold text-foreground">
          Packaging & Unit Rules
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="form-group">
            <Label htmlFor="units_per_package" className="form-label">
              Units per Package <span className="text-destructive">*</span>
            </Label>
            <Input
              id="units_per_package"
              type="number"
              min={1}
              step={1}
              value={form.units_per_package}
              onChange={(e) => {
                set("units_per_package", e.target.value);
                // auto-disable splittable if > 1
                if (Number.parseInt(e.target.value, 10) !== 1) {
                  setForm((prev) => ({
                    ...prev,
                    units_per_package: e.target.value,
                    unit_splittable: false,
                  }));
                  setErrors((prev) => ({
                    ...prev,
                    unit_splittable: undefined,
                  }));
                }
              }}
              className={
                fieldError("units_per_package")
                  ? "border-destructive focus-visible:ring-destructive"
                  : ""
              }
              data-ocid="product-form-units-per-package"
            />
            {fieldError("units_per_package") && (
              <p className="form-error">{fieldError("units_per_package")}</p>
            )}
          </div>

          <div className="form-group">
            <Label htmlFor="unit_volume_weight" className="form-label">
              Volume / Weight <span className="text-destructive">*</span>
            </Label>
            <Input
              id="unit_volume_weight"
              type="number"
              min={0}
              step="any"
              value={form.unit_volume_weight}
              onChange={(e) => set("unit_volume_weight", e.target.value)}
              placeholder="e.g. 1"
              className={
                fieldError("unit_volume_weight")
                  ? "border-destructive focus-visible:ring-destructive"
                  : ""
              }
              data-ocid="product-form-unit-volume-weight"
            />
            {fieldError("unit_volume_weight") && (
              <p className="form-error">{fieldError("unit_volume_weight")}</p>
            )}
          </div>

          <div className="form-group">
            <Label htmlFor="unit_measure" className="form-label">
              Unit Measure <span className="text-destructive">*</span>
            </Label>
            <select
              id="unit_measure"
              value={form.unit_measure}
              onChange={(e) =>
                set("unit_measure", e.target.value as UnitMeasure)
              }
              className="form-input"
              data-ocid="product-form-unit-measure"
            >
              {UNIT_MEASURES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-start gap-3 pt-1">
          <Switch
            id="unit_splittable"
            checked={form.unit_splittable}
            onCheckedChange={(val) => set("unit_splittable", val)}
            disabled={splittableDisabled}
            data-ocid="product-form-unit-splittable"
          />
          <div>
            <Label
              htmlFor="unit_splittable"
              className={`form-label ${splittableDisabled ? "text-muted-foreground" : ""}`}
            >
              Unit splittable
            </Label>
            <p className="text-xs text-muted-foreground mt-0.5">
              Allow fractional quantities (e.g. 0.5). Only available when units
              per package = 1.
            </p>
            {fieldError("unit_splittable") && (
              <p className="form-error mt-1">{fieldError("unit_splittable")}</p>
            )}
          </div>
        </div>
      </div>

      {/* Pricing */}
      <div className="border border-border rounded-lg p-4 space-y-4 bg-muted/20">
        <p className="text-sm font-semibold text-foreground">Pricing</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="form-group">
            <Label htmlFor="price_per_unit_excl_tax" className="form-label">
              Price per Unit (excl. tax){" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              id="price_per_unit_excl_tax"
              type="number"
              min={0}
              step="any"
              value={form.price_per_unit_excl_tax}
              onChange={(e) => set("price_per_unit_excl_tax", e.target.value)}
              placeholder="e.g. 12.50"
              className={
                fieldError("price_per_unit_excl_tax")
                  ? "border-destructive focus-visible:ring-destructive"
                  : ""
              }
              data-ocid="product-form-price-excl-tax"
            />
            {fieldError("price_per_unit_excl_tax") && (
              <p className="form-error">
                {fieldError("price_per_unit_excl_tax")}
              </p>
            )}
          </div>

          <div className="form-group">
            <Label htmlFor="tax_rate" className="form-label">
              Tax Rate (%) <span className="text-destructive">*</span>
            </Label>
            <Input
              id="tax_rate"
              type="number"
              min={0}
              max={100}
              step="any"
              value={form.tax_rate}
              onChange={(e) => set("tax_rate", e.target.value)}
              placeholder="e.g. 12"
              className={
                fieldError("tax_rate")
                  ? "border-destructive focus-visible:ring-destructive"
                  : ""
              }
              data-ocid="product-form-tax-rate"
            />
            {fieldError("tax_rate") && (
              <p className="form-error">{fieldError("tax_rate")}</p>
            )}
          </div>
        </div>

        {/* Live pricing preview */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          {[
            {
              label: "Unit incl. tax",
              value: fmt(computed.price_per_unit_incl_tax),
            },
            {
              label: "Package excl. tax",
              value: fmt(computed.price_per_package_excl_tax),
            },
            {
              label: "Package incl. tax",
              value: fmt(computed.price_per_package_incl_tax),
            },
            {
              label: "Comparison price / unit",
              value: fmt(computed.comparison_price_incl_tax),
            },
          ].map(({ label, value }) => (
            <div
              key={label}
              className="rounded-md bg-background border border-border px-3 py-2"
            >
              <p className="price-label">{label}</p>
              <p
                className={`text-base font-semibold mt-0.5 ${value === "—" ? "text-muted-foreground" : "text-foreground"}`}
              >
                {value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* URLs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="form-group">
          <Label htmlFor="product_url" className="form-label">
            Product URL
          </Label>
          <Input
            id="product_url"
            type="url"
            value={form.product_url}
            onChange={(e) => set("product_url", e.target.value)}
            placeholder="https://…"
            data-ocid="product-form-product-url"
          />
        </div>
        <div className="form-group">
          <Label htmlFor="image_url" className="form-label">
            Image URL
          </Label>
          <Input
            id="image_url"
            type="url"
            value={form.image_url}
            onChange={(e) => set("image_url", e.target.value)}
            placeholder="https://…"
            data-ocid="product-form-image-url"
          />
        </div>
      </div>

      {/* Availability */}
      <div className="flex items-center gap-3">
        <Switch
          id="unavailable"
          checked={form.unavailable}
          onCheckedChange={(val) => set("unavailable", val)}
          data-ocid="product-form-unavailable"
        />
        <Label htmlFor="unavailable" className="form-label cursor-pointer">
          Mark as unavailable
        </Label>
      </div>

      {submitError && (
        <p className="form-error bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2 text-sm">
          {submitError}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
          data-ocid="product-form-cancel"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          data-ocid="product-form-submit"
        >
          {isSubmitting
            ? "Saving…"
            : initialData
              ? "Save Changes"
              : "Create Product"}
        </Button>
      </div>
    </form>
  );
}
