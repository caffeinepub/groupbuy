import type { Principal } from "@icp-sdk/core/principal";

export { Role, UnitMeasure, OrderItemStatus } from "../backend";
export type {
  SupplierPublic,
  ProductPublic,
  CreateSupplierInput,
  UpdateSupplierInput,
  CreateProductInput,
  UpdateProductInput,
} from "../backend";

export type { Principal };

export interface User {
  id: Principal;
  name: string;
  email: string;
  phone: string;
  role: import("../backend").Role;
  createdAt: bigint;
}

export type UserRole = "admin" | "user";

export interface NavItem {
  label: string;
  href: string;
  icon: string;
}

// ─── Supplier ────────────────────────────────────────────────────────────────

export interface Supplier {
  id: bigint;
  name: string;
  website: string | null;
  order_terms: string | null;
  description: string | null;
  createdAt: bigint;
}

export interface SupplierFormData {
  name: string;
  website: string;
  order_terms: string;
  description: string;
}

// ─── Product ─────────────────────────────────────────────────────────────────

export interface Product {
  id: bigint;
  supplier_id: bigint;
  article_number: string;
  name: string;
  brand: string | null;
  product_group: string;
  units_per_package: bigint;
  unit_splittable: boolean;
  unit_volume_weight: number;
  unit_measure: import("../backend").UnitMeasure;
  price_per_unit_excl_tax: number;
  tax_rate: number;
  product_url: string | null;
  image_url: string | null;
  unavailable: boolean;
  createdAt: bigint;
  // Computed pricing
  price_per_package_excl_tax: number;
  price_per_unit_incl_tax: number;
  price_per_package_incl_tax: number;
  comparison_price_incl_tax: number;
}

export interface ProductFormData {
  supplier_id: string; // string for form input, converted to bigint on submit
  article_number: string;
  name: string;
  brand: string;
  product_group: string;
  units_per_package: string; // string for form input
  unit_splittable: boolean;
  unit_volume_weight: string; // string for form input
  unit_measure: import("../backend").UnitMeasure;
  price_per_unit_excl_tax: string; // string for form input
  tax_rate: string; // string for form input
  product_url: string;
  image_url: string;
  unavailable: boolean;
}

// ─── Order ────────────────────────────────────────────────────────────────────

export type Order = {
  id: bigint;
  supplierId: bigint;
  description: string;
  closed: boolean;
  shippingCost?: number;
  closingDate: string;
  paymentInfo?: string;
  pickupInfo?: string;
  moreInfoUrl?: string;
  coordinatorId?: Principal;
  createdAt: bigint;
};

export type OrderItem = {
  id: bigint;
  orderId: bigint;
  productId: bigint;
  userId: Principal;
  quantity: number;
  createdAt: bigint;
  modifiedAt: bigint;
  status: import("../backend").OrderItemStatus;
  removedReason?: string;
  removedAt?: bigint;
  removedByUserId?: Principal;
};

export type OrderSummary = {
  productId: bigint;
  orderId: bigint;
  totalUnitsOrdered: number;
  unitsMissingForFullPackage: number;
  packagesToOrder: bigint;
  lineTotalExclTax: number;
  lineTotalInclTax: number;
  orderableAsIs: boolean;
  activeOrderersCount: bigint;
};

export type OrderFormData = {
  supplier_id: string;
  description: string;
  closing_date: string;
  shipping_cost: string;
  payment_info: string;
  pickup_info: string;
  more_info_url: string;
  coordinator_id: string;
};

// ─── Order Confirmation ────────────────────────────────────────────────────────

export type OrderConfirmation = {
  id: bigint;
  orderId: bigint;
  userId: string;
  confirmationText: string;
  createdAt: bigint;
};

// ─── Message ──────────────────────────────────────────────────────────────────

export type Message = {
  id: bigint;
  orderId: bigint;
  subject: string;
  body: string;
  authorId: Principal;
  createdAt: bigint;
};

export type CreateMessageArgs = {
  orderId: bigint;
  subject: string;
  body: string;
};

// ─── Phase 4 — Aggregation types ──────────────────────────────────────────────

export type ParticipantItemSummary = {
  productName: string;
  quantity: number;
  lineTotalInclTax: number;
};

export type ParticipantSummary = {
  userId: string;
  userName: string;
  items: ParticipantItemSummary[];
  shippingShare: number;
  totalDue: number;
};

export type RemovedItemAudit = {
  orderItemId: bigint;
  productId: bigint;
  productName: string;
  userId: string;
  userName: string;
  quantity: number;
  removedReason?: string;
  removedAt?: bigint;
  removedByUserId?: string;
  removedByUserName?: string;
};
