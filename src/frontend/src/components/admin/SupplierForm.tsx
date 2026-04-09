import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import type {
  CreateSupplierInput,
  SupplierPublic,
  UpdateSupplierInput,
} from "../../backend.d";

export interface SupplierFormValues {
  name: string;
  website: string;
  order_terms: string;
  description: string;
}

interface SupplierFormProps {
  supplier?: SupplierPublic | null;
  onSubmit: (data: CreateSupplierInput | UpdateSupplierInput) => void;
  onCancel: () => void;
  isLoading?: boolean;
}

export function SupplierForm({
  supplier,
  onSubmit,
  onCancel,
  isLoading,
}: SupplierFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SupplierFormValues>({
    defaultValues: {
      name: supplier?.name ?? "",
      website: supplier?.website ?? "",
      order_terms: supplier?.order_terms ?? "",
      description: supplier?.description ?? "",
    },
  });

  useEffect(() => {
    reset({
      name: supplier?.name ?? "",
      website: supplier?.website ?? "",
      order_terms: supplier?.order_terms ?? "",
      description: supplier?.description ?? "",
    });
  }, [supplier, reset]);

  const handleFormSubmit = (values: SupplierFormValues) => {
    const payload: CreateSupplierInput = {
      name: values.name.trim(),
      website: values.website.trim() || undefined,
      order_terms: values.order_terms.trim() || undefined,
      description: values.description.trim() || undefined,
    };
    onSubmit(payload);
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      className="space-y-5"
      noValidate
    >
      {/* Name */}
      <div className="form-group">
        <Label htmlFor="sup-name" className="form-label">
          Supplier name <span className="text-destructive">*</span>
        </Label>
        <Input
          id="sup-name"
          data-ocid="supplier-form-name"
          placeholder="e.g. Warbro Kvarn"
          className={`form-input ${errors.name ? "form-input-error" : ""}`}
          {...register("name", { required: "Name is required" })}
        />
        {errors.name && <p className="form-error">{errors.name.message}</p>}
      </div>

      {/* Website */}
      <div className="form-group">
        <Label htmlFor="sup-website" className="form-label">
          Website{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Input
          id="sup-website"
          type="url"
          data-ocid="supplier-form-website"
          placeholder="https://example.com"
          className="form-input"
          {...register("website", {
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
        {errors.website && (
          <p className="form-error">{errors.website.message}</p>
        )}
      </div>

      {/* Order Terms */}
      <div className="form-group">
        <Label htmlFor="sup-terms" className="form-label">
          Order terms{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Textarea
          id="sup-terms"
          data-ocid="supplier-form-order-terms"
          placeholder="e.g. Minimum order 500 kr, delivery within 5 days…"
          rows={3}
          className="form-input resize-none"
          {...register("order_terms")}
        />
      </div>

      {/* Description */}
      <div className="form-group">
        <Label htmlFor="sup-description" className="form-label">
          Description{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Textarea
          id="sup-description"
          data-ocid="supplier-form-description"
          placeholder="Brief notes about this supplier…"
          rows={3}
          className="form-input resize-none"
          {...register("description")}
        />
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
          data-ocid="supplier-form-cancel"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
          data-ocid="supplier-form-submit"
        >
          {isLoading ? "Saving…" : supplier ? "Save changes" : "Add supplier"}
        </Button>
      </div>
    </form>
  );
}
