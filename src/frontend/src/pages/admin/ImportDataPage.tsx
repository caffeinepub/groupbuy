import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActor } from "@caffeineai/core-infrastructure";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { actorFactory } from "../../lib/actor";

// ─── Types ────────────────────────────────────────────────────────────────────

type UnitMeasure = "pcs" | "kg" | "g" | "l" | "ml" | "cl";

interface SupplierInput {
  name: string;
  website?: string;
  order_terms?: string;
  description?: string;
}

interface ProductInput {
  supplier_id: number;
  article_number: string;
  name: string;
  brand?: string;
  product_group: string;
  units_per_package: number;
  unit_splittable: boolean;
  unit_volume_weight: number;
  unit_measure: UnitMeasure;
  price_per_unit_excl_tax: number;
  tax_rate: number;
  product_url?: string;
  image_url?: string;
  unavailable?: boolean;
}

interface ValidationError {
  index: number;
  type: "supplier" | "product";
  reason: string;
}

interface ParsedData {
  validSuppliers: SupplierInput[];
  validProducts: ProductInput[];
  errors: ValidationError[];
}

interface SuccessResult {
  suppliersImported: number;
  productsImported: number;
}

// ─── CSV parser ───────────────────────────────────────────────────────────────

/**
 * Minimal RFC-4180-compliant CSV parser.
 * Handles quoted fields that may contain commas and newlines.
 * Returns an array of rows, each row being an array of string values.
 */
function parseCSV(text: string): string[][] {
  const rows: string[][] = [];
  let field = "";
  let inQuotes = false;
  let row: string[] = [];
  // Normalise line endings
  const str = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    const next = str[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\n") {
        row.push(field);
        field = "";
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
  }
  // Last field/row
  row.push(field);
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

/** Turn array-of-rows into array-of-objects using the first row as headers. */
function csvToObjects(rows: string[][]): Record<string, string>[] {
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((row) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = (row[i] ?? "").trim();
    });
    return obj;
  });
}

// ─── Validation ───────────────────────────────────────────────────────────────

const VALID_MEASURES: UnitMeasure[] = ["pcs", "kg", "g", "l", "ml", "cl"];

function validateAndParseSupplier(
  row: Record<string, string>,
  index: number,
): { supplier: SupplierInput } | { error: ValidationError } {
  if (!row.name || !row.name.trim()) {
    return {
      error: {
        index,
        type: "supplier",
        reason: "Missing required field: name",
      },
    };
  }
  return {
    supplier: {
      name: row.name.trim(),
      website: row.website?.trim() || undefined,
      order_terms: row.order_terms?.trim() || undefined,
      description: row.description?.trim() || undefined,
    },
  };
}

function validateAndParseProduct(
  row: Record<string, string>,
  index: number,
): { product: ProductInput } | { error: ValidationError } {
  const err = (reason: string): { error: ValidationError } => ({
    error: { index, type: "product", reason },
  });

  const supplierIdRaw = row.supplier_id?.trim();
  if (!supplierIdRaw) return err("Missing required field: supplier_id");
  const supplierId = Number(supplierIdRaw);
  if (!Number.isFinite(supplierId)) return err("supplier_id must be a number");

  if (!row.article_number?.trim())
    return err("Missing required field: article_number");
  if (!row.name?.trim()) return err("Missing required field: name");
  if (!row.product_group?.trim())
    return err("Missing required field: product_group");

  const uppRaw = row.units_per_package?.trim();
  if (!uppRaw) return err("Missing required field: units_per_package");
  const unitsPerPackage = Number(uppRaw);
  if (!Number.isInteger(unitsPerPackage) || unitsPerPackage < 1)
    return err("units_per_package must be an integer >= 1");

  const splittableRaw = row.unit_splittable?.trim().toLowerCase();
  if (splittableRaw !== "true" && splittableRaw !== "false")
    return err("unit_splittable must be true or false");
  const unitSplittable = splittableRaw === "true";
  if (unitSplittable && unitsPerPackage !== 1)
    return err("unit_splittable can only be true when units_per_package = 1");

  const uvwRaw = row.unit_volume_weight?.trim();
  if (!uvwRaw) return err("Missing required field: unit_volume_weight");
  const unitVolumeWeight = Number(uvwRaw);
  if (!Number.isFinite(unitVolumeWeight) || unitVolumeWeight < 0)
    return err("unit_volume_weight must be a non-negative number");

  const measure = row.unit_measure?.trim() as UnitMeasure;
  if (!VALID_MEASURES.includes(measure))
    return err(`unit_measure must be one of: ${VALID_MEASURES.join(", ")}`);

  const priceRaw = row.price_per_unit_excl_tax?.trim();
  if (!priceRaw) return err("Missing required field: price_per_unit_excl_tax");
  const price = Number(priceRaw);
  if (!Number.isFinite(price) || price < 0)
    return err("price_per_unit_excl_tax must be a non-negative number");

  const taxRaw = row.tax_rate?.trim();
  if (!taxRaw) return err("Missing required field: tax_rate");
  const taxRate = Number(taxRaw);
  if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 1)
    return err(
      "tax_rate must be a decimal between 0 and 1 (e.g. 0.12 for 12%)",
    );

  const unavailableRaw = row.unavailable?.trim().toLowerCase();
  const unavailable = unavailableRaw === "true";

  return {
    product: {
      supplier_id: supplierId,
      article_number: row.article_number.trim(),
      name: row.name.trim(),
      brand: row.brand?.trim() || undefined,
      product_group: row.product_group.trim(),
      units_per_package: unitsPerPackage,
      unit_splittable: unitSplittable,
      unit_volume_weight: unitVolumeWeight,
      unit_measure: measure,
      price_per_unit_excl_tax: price,
      tax_rate: taxRate,
      product_url: row.product_url?.trim() || undefined,
      image_url: row.image_url?.trim() || undefined,
      unavailable,
    },
  };
}

function parseSupplierCSV(text: string): ParsedData {
  const errors: ValidationError[] = [];
  const validSuppliers: SupplierInput[] = [];
  const rows = parseCSV(text);
  const objects = csvToObjects(rows);
  if (objects.length === 0) {
    errors.push({
      index: 0,
      type: "supplier",
      reason: "No data rows found in CSV",
    });
    return { validSuppliers, validProducts: [], errors };
  }
  objects.forEach((obj, i) => {
    const result = validateAndParseSupplier(obj, i + 1);
    if ("error" in result) errors.push(result.error);
    else validSuppliers.push(result.supplier);
  });
  return { validSuppliers, validProducts: [], errors };
}

function parseProductCSV(text: string): ParsedData {
  const errors: ValidationError[] = [];
  const validProducts: ProductInput[] = [];
  const rows = parseCSV(text);
  const objects = csvToObjects(rows);
  if (objects.length === 0) {
    errors.push({
      index: 0,
      type: "product",
      reason: "No data rows found in CSV",
    });
    return { validSuppliers: [], validProducts, errors };
  }
  objects.forEach((obj, i) => {
    const result = validateAndParseProduct(obj, i + 1);
    if ("error" in result) errors.push(result.error);
    else validProducts.push(result.product);
  });
  return { validSuppliers: [], validProducts, errors };
}

// ─── CSV Template data ────────────────────────────────────────────────────────

const SUPPLIER_HEADERS = "name,website,order_terms,description";
const PRODUCT_HEADERS =
  "supplier_id,article_number,name,brand,product_group,units_per_package,unit_splittable,unit_volume_weight,unit_measure,price_per_unit_excl_tax,tax_rate,product_url,image_url,unavailable";

const SUPPLIER_TEMPLATE_CSV = [
  SUPPLIER_HEADERS,
  `Warbro Kvarn,https://warbro.se,"Min order 500 SEK, delivery 2 weeks","Organic grain mill in Sweden"`,
  `Example Supplier,,,"Another supplier with no website"`,
].join("\n");

const PRODUCT_TEMPLATE_CSV = [
  PRODUCT_HEADERS,
  "0,WK-001,Stoneground Wheat Flour 20kg,Warbro Kvarn,Flour,1,true,20,kg,89.00,0.12,,,false",
  "0,WK-002,Organic Rye Flour 2kg (case of 6),Warbro Kvarn,Flour,6,false,2,kg,29.00,0.12,,,false",
].join("\n");

function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Page component ───────────────────────────────────────────────────────────

type PageMode = "select" | "preview" | "success";

export function ImportDataPage() {
  const { actor } = useActor(actorFactory);

  const [mode, setMode] = useState<PageMode>("select");
  const [supplierParsed, setSupplierParsed] = useState<ParsedData | null>(null);
  const [productParsed, setProductParsed] = useState<ParsedData | null>(null);
  const [supplierFileName, setSupplierFileName] = useState("");
  const [productFileName, setProductFileName] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [successResult, setSuccessResult] = useState<SuccessResult | null>(
    null,
  );

  const supplierFileRef = useRef<HTMLInputElement>(null);
  const productFileRef = useRef<HTMLInputElement>(null);

  // Combined parsed view for preview
  const combinedParsed: ParsedData = {
    validSuppliers: supplierParsed?.validSuppliers ?? [],
    validProducts: productParsed?.validProducts ?? [],
    errors: [
      ...(supplierParsed?.errors ?? []),
      ...(productParsed?.errors ?? []),
    ],
  };
  const hasAnyFile = !!supplierFileName || !!productFileName;

  const handleSupplierFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSupplierFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const result = parseSupplierCSV(ev.target?.result as string);
        setSupplierParsed(result);
        if (result.validSuppliers.length > 0 || result.errors.length > 0) {
          setMode("preview");
        }
      } catch {
        toast.error("Failed to parse supplier CSV.");
        setSupplierFileName("");
        if (supplierFileRef.current) supplierFileRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleProductFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProductFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const result = parseProductCSV(ev.target?.result as string);
        setProductParsed(result);
        if (result.validProducts.length > 0 || result.errors.length > 0) {
          setMode("preview");
        }
      } catch {
        toast.error("Failed to parse product CSV.");
        setProductFileName("");
        if (productFileRef.current) productFileRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    setSupplierParsed(null);
    setProductParsed(null);
    setSupplierFileName("");
    setProductFileName("");
    setMode("select");
    if (supplierFileRef.current) supplierFileRef.current.value = "";
    if (productFileRef.current) productFileRef.current.value = "";
  };

  const handleImport = async () => {
    if (!actor) return;
    setIsImporting(true);
    try {
      let suppliersImported = 0;
      let productsImported = 0;
      const importedSupplierIds: bigint[] = [];

      if (combinedParsed.validSuppliers.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (await (actor as any).importSuppliers(
          combinedParsed.validSuppliers.map((s) => ({
            name: s.name,
            website: s.website,
            order_terms: s.order_terms,
            description: s.description,
          })),
        )) as
          | {
              __kind__: "ok";
              ok: {
                errors: Array<[bigint, string]>;
                successCount: bigint;
                createdIds: bigint[];
              };
            }
          | { __kind__: "err"; err: string };
        if (result.__kind__ === "err") throw new Error(result.err);
        suppliersImported = Number(result.ok.successCount);
        // Populate importedSupplierIds from the returned createdIds array
        const ids = Array.isArray(result.ok.createdIds)
          ? result.ok.createdIds
          : [];
        for (const id of ids) {
          importedSupplierIds.push(id);
        }
      }

      if (combinedParsed.validProducts.length > 0) {
        const suppliersInFile = combinedParsed.validSuppliers.length;
        const products = combinedParsed.validProducts.map((p) => {
          let resolvedId: bigint;
          if (
            p.supplier_id < suppliersInFile &&
            importedSupplierIds[p.supplier_id] !== undefined
          ) {
            resolvedId = importedSupplierIds[p.supplier_id];
          } else {
            resolvedId = BigInt(p.supplier_id);
          }
          return {
            supplier_id: resolvedId,
            article_number: p.article_number,
            name: p.name,
            brand: p.brand,
            product_group: p.product_group,
            units_per_package: BigInt(p.units_per_package),
            unit_splittable: p.unit_splittable,
            unit_volume_weight: p.unit_volume_weight,
            unit_measure: p.unit_measure,
            price_per_unit_excl_tax: p.price_per_unit_excl_tax,
            tax_rate: p.tax_rate,
            product_url: p.product_url,
            image_url: p.image_url,
            unavailable: p.unavailable ?? false,
          };
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = (await (actor as any).importProducts(products)) as
          | {
              __kind__: "ok";
              ok: { errors: Array<[bigint, string]>; successCount: bigint };
            }
          | { __kind__: "err"; err: string };
        if (result.__kind__ === "err") throw new Error(result.err);
        productsImported = Number(result.ok.successCount);
      }

      setSuccessResult({ suppliersImported, productsImported });
      setMode("success");
      toast.success("Import completed successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Import failed");
    } finally {
      setIsImporting(false);
    }
  };

  if (mode === "success" && successResult) {
    return <SuccessView result={successResult} onReset={handleReset} />;
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* ── Page header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="p-2 rounded-lg bg-primary/10 text-primary shrink-0">
          <Upload size={20} />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-display font-semibold text-foreground">
            Import Data
          </h1>
          <p className="text-sm text-muted-foreground">
            Bulk import suppliers and products from CSV files
          </p>
        </div>
      </div>

      {mode === "select" ? (
        <SelectView
          supplierFileRef={supplierFileRef}
          productFileRef={productFileRef}
          supplierFileName={supplierFileName}
          productFileName={productFileName}
          onSupplierFile={handleSupplierFile}
          onProductFile={handleProductFile}
          onPreview={() => setMode("preview")}
          hasAnyFile={hasAnyFile}
          combinedParsed={combinedParsed}
        />
      ) : mode === "preview" && hasAnyFile ? (
        <PreviewView
          parsed={combinedParsed}
          supplierFileName={supplierFileName}
          productFileName={productFileName}
          isImporting={isImporting}
          onImport={handleImport}
          onReset={handleReset}
        />
      ) : null}
    </div>
  );
}

// ─── CopyButton ───────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  };
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleCopy}
      data-ocid="copy-header-btn"
      className="shrink-0 h-8 text-xs gap-1.5"
    >
      {copied ? (
        <>
          <CheckCircle2 size={13} className="text-primary" />
          Copied!
        </>
      ) : (
        <>
          <ClipboardCopy size={13} />
          Copy
        </>
      )}
    </Button>
  );
}

// ─── CSV section card ─────────────────────────────────────────────────────────

function CsvUploadSection({
  title,
  description,
  instructions,
  headerRow,
  templateCsv,
  templateFilename,
  fileInputRef,
  fileName,
  accept,
  onFileChange,
  dataOcid,
}: {
  title: string;
  description: string;
  instructions: React.ReactNode;
  headerRow: string;
  templateCsv: string;
  templateFilename: string;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  fileName: string;
  accept: string;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  dataOcid: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border bg-muted/20 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground font-display">
            {title}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 h-8 text-xs gap-1.5"
          onClick={() => downloadCSV(templateCsv, templateFilename)}
          data-ocid={`download-${dataOcid}-template`}
        >
          <Download size={13} />
          Template
        </Button>
      </div>

      <div className="p-5 space-y-5">
        {/* Instructions */}
        <div className="space-y-3">{instructions}</div>

        {/* Copy-paste header row */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Column headers — copy &amp; paste into your spreadsheet
            </p>
            <CopyButton text={headerRow} />
          </div>
          <div className="rounded-md bg-muted/40 border border-border px-3 py-2 font-mono text-xs text-foreground break-all select-all">
            {headerRow}
          </div>
        </div>

        {/* File drop zone */}
        <label
          htmlFor={`${dataOcid}-file`}
          className="flex flex-col sm:flex-row items-center gap-4 w-full border-2 border-dashed border-border rounded-lg bg-background hover:bg-muted/20 hover:border-primary/50 transition-colors duration-200 cursor-pointer px-5 py-6"
          data-ocid={`${dataOcid}-dropzone`}
        >
          <div className="p-3 rounded-full bg-primary/10 text-primary shrink-0">
            <FileSpreadsheet size={24} />
          </div>
          <div className="text-center sm:text-left flex-1 min-w-0">
            {fileName ? (
              <>
                <p className="text-sm font-semibold text-foreground truncate">
                  {fileName}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  File selected — click to replace
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-foreground">
                  Select a CSV file
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Click to browse or drop a .csv file here
                </p>
              </>
            )}
          </div>
          <Button
            variant="outline"
            size="sm"
            type="button"
            className="shrink-0"
            onClick={(e) => {
              e.preventDefault();
              fileInputRef.current?.click();
            }}
          >
            Browse files
          </Button>
          <input
            id={`${dataOcid}-file`}
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={onFileChange}
            className="sr-only"
            data-ocid={`${dataOcid}-input`}
          />
        </label>
      </div>
    </div>
  );
}

// ─── Select view ──────────────────────────────────────────────────────────────

function SelectView({
  supplierFileRef,
  productFileRef,
  supplierFileName,
  productFileName,
  onSupplierFile,
  onProductFile,
  onPreview,
  hasAnyFile,
  combinedParsed,
}: {
  supplierFileRef: React.RefObject<HTMLInputElement | null>;
  productFileRef: React.RefObject<HTMLInputElement | null>;
  supplierFileName: string;
  productFileName: string;
  onSupplierFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onProductFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onPreview: () => void;
  hasAnyFile: boolean;
  combinedParsed: ParsedData;
}) {
  const hasValid =
    combinedParsed.validSuppliers.length > 0 ||
    combinedParsed.validProducts.length > 0;

  return (
    <div className="space-y-6">
      {/* Workflow overview */}
      <div className="rounded-lg border border-border bg-muted/20 px-5 py-4 space-y-2">
        <p className="text-sm font-semibold text-foreground">
          Three ways to use CSV import
        </p>
        <ul className="text-sm text-muted-foreground space-y-1 list-none">
          <li className="flex gap-2">
            <span className="font-mono text-primary font-bold shrink-0">
              A.
            </span>
            <span>
              <strong className="text-foreground">Suppliers only</strong> —
              upload a suppliers CSV. Supplier IDs will be assigned
              automatically.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="font-mono text-primary font-bold shrink-0">
              B.
            </span>
            <span>
              <strong className="text-foreground">Products only</strong> —
              upload a products CSV. Use the canister ID shown in{" "}
              <Link
                to="/admin/suppliers"
                className="text-primary underline-offset-2 hover:underline"
              >
                Admin → Suppliers
              </Link>{" "}
              in the{" "}
              <code className="text-xs bg-muted px-1 rounded">supplier_id</code>{" "}
              column.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="font-mono text-primary font-bold shrink-0">
              C.
            </span>
            <span>
              <strong className="text-foreground">Both at once</strong> — upload
              both CSVs in the same session. In the products CSV, use{" "}
              <code className="text-xs bg-muted px-1 rounded">0</code>,{" "}
              <code className="text-xs bg-muted px-1 rounded">1</code>,{" "}
              <code className="text-xs bg-muted px-1 rounded">2</code>… to
              reference newly imported suppliers by their row order in the
              suppliers CSV.
            </span>
          </li>
        </ul>
      </div>

      {/* Supplier CSV section */}
      <CsvUploadSection
        title="Suppliers CSV"
        description="Import one or more suppliers in bulk."
        instructions={
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">Required:</span>{" "}
              <code className="bg-muted px-1 rounded text-xs">name</code>
            </p>
            <p>
              <span className="font-semibold text-foreground">Optional:</span>{" "}
              <code className="bg-muted px-1 rounded text-xs">website</code>,{" "}
              <code className="bg-muted px-1 rounded text-xs">order_terms</code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">description</code>
            </p>
            <p>
              If a field contains a comma, wrap the value in double-quotes in
              your CSV.
            </p>
          </div>
        }
        headerRow={SUPPLIER_HEADERS}
        templateCsv={SUPPLIER_TEMPLATE_CSV}
        templateFilename="suppliers-template.csv"
        fileInputRef={supplierFileRef}
        fileName={supplierFileName}
        accept=".csv,text/csv"
        onFileChange={onSupplierFile}
        dataOcid="supplier-csv"
      />

      {/* Product CSV section */}
      <CsvUploadSection
        title="Products CSV"
        description="Import products and link them to suppliers."
        instructions={
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">Required:</span>{" "}
              <code className="bg-muted px-1 rounded text-xs">supplier_id</code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">
                article_number
              </code>
              , <code className="bg-muted px-1 rounded text-xs">name</code>,{" "}
              <code className="bg-muted px-1 rounded text-xs">
                product_group
              </code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">
                units_per_package
              </code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">
                unit_splittable
              </code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">
                unit_volume_weight
              </code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">
                unit_measure
              </code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">
                price_per_unit_excl_tax
              </code>
              , <code className="bg-muted px-1 rounded text-xs">tax_rate</code>
            </p>
            <p>
              <span className="font-semibold text-foreground">Optional:</span>{" "}
              <code className="bg-muted px-1 rounded text-xs">brand</code>,{" "}
              <code className="bg-muted px-1 rounded text-xs">product_url</code>
              , <code className="bg-muted px-1 rounded text-xs">image_url</code>
              ,{" "}
              <code className="bg-muted px-1 rounded text-xs">unavailable</code>
            </p>
            <ul className="list-disc list-inside space-y-0.5 text-xs mt-1">
              <li>
                <code className="bg-muted px-1 rounded">unit_measure</code>: one
                of{" "}
                <strong className="text-foreground">
                  pcs, kg, g, l, ml, cl
                </strong>
              </li>
              <li>
                <code className="bg-muted px-1 rounded">tax_rate</code>:
                decimal, e.g. <strong className="text-foreground">0.25</strong>{" "}
                for 25% VAT
              </li>
              <li>
                <code className="bg-muted px-1 rounded">unit_splittable</code>:
                only <strong className="text-foreground">true</strong> when{" "}
                <code className="bg-muted px-1 rounded">
                  units_per_package = 1
                </code>
              </li>
              <li>
                <code className="bg-muted px-1 rounded">unavailable</code>:
                true/false, defaults to false
              </li>
            </ul>
          </div>
        }
        headerRow={PRODUCT_HEADERS}
        templateCsv={PRODUCT_TEMPLATE_CSV}
        templateFilename="products-template.csv"
        fileInputRef={productFileRef}
        fileName={productFileName}
        accept=".csv,text/csv"
        onFileChange={onProductFile}
        dataOcid="product-csv"
      />

      {/* Show preview button once files are loaded */}
      {hasAnyFile && (
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <div className="flex flex-wrap gap-2 flex-1 items-center">
            {combinedParsed.validSuppliers.length > 0 && (
              <Badge variant="secondary">
                {combinedParsed.validSuppliers.length} supplier
                {combinedParsed.validSuppliers.length !== 1 ? "s" : ""} ready
              </Badge>
            )}
            {combinedParsed.validProducts.length > 0 && (
              <Badge variant="secondary">
                {combinedParsed.validProducts.length} product
                {combinedParsed.validProducts.length !== 1 ? "s" : ""} ready
              </Badge>
            )}
            {combinedParsed.errors.length > 0 && (
              <Badge variant="destructive">
                {combinedParsed.errors.length} error
                {combinedParsed.errors.length !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>
          <Button
            onClick={onPreview}
            disabled={!hasValid}
            data-ocid="preview-btn"
            className="sm:ml-auto"
          >
            Review &amp; Import
          </Button>
        </div>
      )}

      {/* Field reference */}
      <div className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <h2 className="text-sm font-semibold text-foreground">
            Field reference
          </h2>
        </div>
        <div className="p-4 space-y-5">
          <FieldTable
            title="Supplier fields"
            rows={[
              { field: "name", type: "string", required: true, notes: "" },
              {
                field: "website",
                type: "string (URL)",
                required: false,
                notes: "",
              },
              {
                field: "order_terms",
                type: "string",
                required: false,
                notes: "Delivery terms, minimums, etc.",
              },
              {
                field: "description",
                type: "string",
                required: false,
                notes: "",
              },
            ]}
          />
          <FieldTable
            title="Product fields"
            rows={[
              {
                field: "supplier_id",
                type: "number",
                required: true,
                notes: "Canister ID or 0-based index into suppliers CSV",
              },
              {
                field: "article_number",
                type: "string",
                required: true,
                notes: "",
              },
              { field: "name", type: "string", required: true, notes: "" },
              { field: "brand", type: "string", required: false, notes: "" },
              {
                field: "product_group",
                type: "string",
                required: true,
                notes: "Category / group name",
              },
              {
                field: "units_per_package",
                type: "integer ≥ 1",
                required: true,
                notes: "Units in one wholesale case",
              },
              {
                field: "unit_splittable",
                type: "true | false",
                required: true,
                notes: "Only true when units_per_package = 1",
              },
              {
                field: "unit_volume_weight",
                type: "number",
                required: true,
                notes: "Weight or volume of one unit",
              },
              {
                field: "unit_measure",
                type: "pcs | kg | g | l | ml | cl",
                required: true,
                notes: "",
              },
              {
                field: "price_per_unit_excl_tax",
                type: "number ≥ 0",
                required: true,
                notes: "",
              },
              {
                field: "tax_rate",
                type: "0–1 decimal",
                required: true,
                notes: "e.g. 0.12 for 12% VAT",
              },
              {
                field: "product_url",
                type: "string (URL)",
                required: false,
                notes: "",
              },
              {
                field: "image_url",
                type: "string (URL)",
                required: false,
                notes: "",
              },
              {
                field: "unavailable",
                type: "true | false",
                required: false,
                notes: "Hidden from ordering if true",
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

// ─── FieldTable ───────────────────────────────────────────────────────────────

function FieldTable({
  title,
  rows,
}: {
  title: string;
  rows: { field: string; type: string; required: boolean; notes: string }[];
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
        {title}
      </p>
      <div className="rounded border border-border overflow-hidden">
        <table className="w-full text-xs">
          <thead className="bg-muted/40">
            <tr>
              <th className="text-left px-3 py-2 font-semibold text-muted-foreground">
                Field
              </th>
              <th className="text-left px-3 py-2 font-semibold text-muted-foreground">
                Type
              </th>
              <th className="text-left px-3 py-2 font-semibold text-muted-foreground hidden sm:table-cell">
                Notes
              </th>
              <th className="text-center px-3 py-2 font-semibold text-muted-foreground w-20">
                Required
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {rows.map((r) => (
              <tr key={r.field}>
                <td className="px-3 py-2 font-mono text-foreground">
                  {r.field}
                </td>
                <td className="px-3 py-2 text-muted-foreground">{r.type}</td>
                <td className="px-3 py-2 text-muted-foreground hidden sm:table-cell">
                  {r.notes || "—"}
                </td>
                <td className="px-3 py-2 text-center">
                  {r.required ? (
                    <span className="inline-block w-2 h-2 rounded-full bg-primary" />
                  ) : (
                    <span className="text-muted-foreground/50">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Preview view ─────────────────────────────────────────────────────────────

function PreviewView({
  parsed,
  supplierFileName,
  productFileName,
  isImporting,
  onImport,
  onReset,
}: {
  parsed: ParsedData;
  supplierFileName: string;
  productFileName: string;
  isImporting: boolean;
  onImport: () => void;
  onReset: () => void;
}) {
  const hasErrors = parsed.errors.length > 0;
  const hasValid =
    parsed.validSuppliers.length > 0 || parsed.validProducts.length > 0;

  return (
    <div className="space-y-5">
      {/* File + summary bar */}
      <div className="rounded-lg border border-border bg-card px-4 py-3 flex flex-wrap items-center gap-3">
        <FileSpreadsheet size={18} className="text-primary shrink-0" />
        <div className="flex flex-col min-w-0 flex-1">
          {supplierFileName && (
            <span className="text-sm font-medium text-foreground truncate">
              {supplierFileName}
            </span>
          )}
          {productFileName && (
            <span className="text-sm font-medium text-foreground truncate">
              {productFileName}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" data-ocid="import-supplier-count">
            {parsed.validSuppliers.length} supplier
            {parsed.validSuppliers.length !== 1 ? "s" : ""}
          </Badge>
          <Badge variant="secondary" data-ocid="import-product-count">
            {parsed.validProducts.length} product
            {parsed.validProducts.length !== 1 ? "s" : ""}
          </Badge>
          {hasErrors && (
            <Badge variant="destructive" data-ocid="import-error-count">
              {parsed.errors.length} error
              {parsed.errors.length !== 1 ? "s" : ""}
            </Badge>
          )}
        </div>
      </div>

      {/* Validation errors */}
      {hasErrors && (
        <Alert variant="destructive" data-ocid="import-validation-errors">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <p className="font-semibold mb-2">
              {parsed.errors.length} row{parsed.errors.length !== 1 ? "s" : ""}{" "}
              had validation errors and will be skipped:
            </p>
            <ul className="space-y-1 text-xs">
              {parsed.errors.map((e, i) => (
                <li key={`${e.type}-${e.index}-${i}`} className="flex gap-2">
                  <span className="font-mono shrink-0 opacity-70">
                    [{e.type} row {e.index}]
                  </span>
                  <span>{e.reason}</span>
                </li>
              ))}
            </ul>
            {hasValid && (
              <p className="mt-2 text-sm font-medium">
                Valid rows will still be imported — proceed or cancel to fix and
                re-upload.
              </p>
            )}
          </AlertDescription>
        </Alert>
      )}

      {!hasValid && (
        <Alert data-ocid="import-no-valid-records">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No valid records found. Please fix the errors and upload again.
          </AlertDescription>
        </Alert>
      )}

      {/* Preview tabs */}
      {hasValid && (
        <Tabs
          defaultValue={
            parsed.validSuppliers.length > 0 ? "suppliers" : "products"
          }
          data-ocid="import-preview-tabs"
        >
          <TabsList>
            <TabsTrigger value="suppliers" data-ocid="import-tab-suppliers">
              Suppliers ({parsed.validSuppliers.length})
            </TabsTrigger>
            <TabsTrigger value="products" data-ocid="import-tab-products">
              Products ({parsed.validProducts.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="suppliers" className="mt-4">
            {parsed.validSuppliers.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No suppliers to import
              </p>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden md:block rounded-lg border border-border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 border-b border-border">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          #
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Name
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Website
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Order terms
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {parsed.validSuppliers.map((s, i) => (
                        <tr
                          key={`${s.name}-${i}`}
                          data-ocid="import-supplier-row"
                        >
                          <td className="px-4 py-3 text-muted-foreground font-mono text-xs">
                            {i}
                          </td>
                          <td className="px-4 py-3 font-medium text-foreground">
                            {s.name}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs truncate max-w-[160px]">
                            {s.website || "—"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs max-w-xs">
                            {s.order_terms ? (
                              <span className="line-clamp-2">
                                {s.order_terms}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {/* Mobile cards */}
                <div
                  className="md:hidden space-y-2"
                  data-ocid="import-suppliers-card-list"
                >
                  {parsed.validSuppliers.map((s, i) => (
                    <div
                      key={`${s.name}-${i}`}
                      className="bg-card border border-border rounded-lg p-4 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">
                          #{i}
                        </span>
                        <span className="font-semibold text-foreground">
                          {s.name}
                        </span>
                      </div>
                      {s.website && (
                        <p className="text-xs text-primary truncate">
                          {s.website}
                        </p>
                      )}
                      {s.order_terms && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {s.order_terms}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="products" className="mt-4">
            {parsed.validProducts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No products to import
              </p>
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden md:block rounded-lg border border-border overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/40 border-b border-border">
                      <tr>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Article #
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Name
                        </th>
                        <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Group
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Pkg
                        </th>
                        <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Split
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Excl. tax
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                          Incl. tax
                        </th>
                        <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          VAT
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {parsed.validProducts.map((p, i) => {
                        const inclTax =
                          p.price_per_unit_excl_tax * (1 + p.tax_rate);
                        return (
                          <tr
                            key={`${p.article_number}-${i}`}
                            data-ocid="import-product-row"
                          >
                            <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                              {p.article_number}
                            </td>
                            <td className="px-4 py-3 font-medium text-foreground">
                              <span className="line-clamp-1">{p.name}</span>
                              {p.brand && (
                                <span className="text-xs text-muted-foreground block">
                                  {p.brand}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-muted-foreground text-xs">
                              {p.product_group}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs">
                              {p.units_per_package} {p.unit_measure}
                            </td>
                            <td className="px-4 py-3 text-center">
                              {p.unit_splittable ? (
                                <span className="text-primary text-xs font-medium">
                                  Yes
                                </span>
                              ) : (
                                <span className="text-muted-foreground text-xs">
                                  No
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs">
                              {p.price_per_unit_excl_tax.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-medium text-foreground">
                              {inclTax.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                              {(p.tax_rate * 100).toFixed(0)}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {/* Mobile cards */}
                <div
                  className="md:hidden space-y-2"
                  data-ocid="import-products-card-list"
                >
                  {parsed.validProducts.map((p, i) => {
                    const inclTax =
                      p.price_per_unit_excl_tax * (1 + p.tax_rate);
                    return (
                      <div
                        key={`${p.article_number}-${i}`}
                        className="bg-card border border-border rounded-lg p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {p.name}
                            </p>
                            {p.brand && (
                              <p className="text-xs text-muted-foreground">
                                {p.brand}
                              </p>
                            )}
                          </div>
                          <Badge
                            variant="secondary"
                            className="shrink-0 text-xs font-mono"
                          >
                            {p.article_number}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>{p.product_group}</span>
                          <span>
                            {p.units_per_package} {p.unit_measure}/pkg
                          </span>
                          {p.unit_splittable && (
                            <span className="text-primary font-medium">
                              Splittable
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-xs border-t border-border pt-2">
                          <span className="text-muted-foreground">
                            Incl. {(p.tax_rate * 100).toFixed(0)}% VAT
                          </span>
                          <span className="font-mono font-semibold text-foreground">
                            {inclTax.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <Button
          variant="outline"
          onClick={onReset}
          disabled={isImporting}
          data-ocid="import-cancel-btn"
        >
          <ArrowLeft size={16} className="mr-1" />
          Back / Choose different files
        </Button>
        <Button
          onClick={onImport}
          disabled={!hasValid || isImporting}
          data-ocid="import-confirm-btn"
          className="sm:ml-auto min-h-10"
        >
          {isImporting ? (
            <>Importing…</>
          ) : (
            <>
              <Upload size={16} className="mr-1" />
              Import{" "}
              {parsed.validSuppliers.length + parsed.validProducts.length}{" "}
              record
              {parsed.validSuppliers.length + parsed.validProducts.length !== 1
                ? "s"
                : ""}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

// ─── Success view ─────────────────────────────────────────────────────────────

function SuccessView({
  result,
  onReset,
}: { result: SuccessResult; onReset: () => void }) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div
        className="flex flex-col items-center justify-center py-16 px-6 text-center border border-border rounded-lg bg-card space-y-5"
        data-ocid="import-success-view"
      >
        <div className="p-4 rounded-full bg-primary/10 text-primary">
          <CheckCircle2 size={40} />
        </div>
        <div>
          <h2 className="text-xl font-display font-semibold text-foreground">
            Import complete!
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Your data has been imported successfully.
          </p>
        </div>
        <div className="flex gap-4">
          <div className="text-center">
            <p className="text-3xl font-display font-bold text-primary">
              {result.suppliersImported}
            </p>
            <p className="text-sm text-muted-foreground">
              Supplier{result.suppliersImported !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="w-px bg-border" />
          <div className="text-center">
            <p className="text-3xl font-display font-bold text-primary">
              {result.productsImported}
            </p>
            <p className="text-sm text-muted-foreground">
              Product{result.productsImported !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 pt-2 w-full max-w-sm">
          <Button
            asChild
            variant="outline"
            className="flex-1"
            data-ocid="import-view-suppliers-btn"
          >
            <Link to="/admin/suppliers">View Suppliers</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="flex-1"
            data-ocid="import-view-products-btn"
          >
            <Link to="/admin/products">View Products</Link>
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          data-ocid="import-another-btn"
        >
          Import another file
        </Button>
      </div>
    </div>
  );
}
