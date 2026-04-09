import type { backendInterface, OrderConfirmation, OrderItemPublic, OrderPublic, OrderSummary, ProductPublic, RemovedItemAudit, SupplierPublic, UserPublic } from "../backend";
import { OrderItemStatus, Role, UnitMeasure } from "../backend";
import type { Principal } from "@icp-sdk/core/principal";

// ─── Message mock type (matches backend MessagePublic shape) ──────────────────
type MockMessage = {
  id: bigint;
  orderId: bigint;
  subject: string;
  body: string;
  authorId: Principal;
  createdAt: bigint;
};

const mockPrincipal = { toText: () => "aaaaa-aa", _isPrincipal: true } as unknown as Principal;
const adminPrincipal = { toText: () => "bbbbb-bb", _isPrincipal: true } as unknown as Principal;

const mockUser: UserPublic = {
  id: mockPrincipal,
  name: "Anna Lindström",
  email: "anna@example.com",
  phone: "+46 70 123 4567",
  role: Role.user,
  createdAt: BigInt(1700000000000000000),
};

const mockSuppliers: SupplierPublic[] = [
  {
    id: BigInt(1),
    name: "Warbro Kvarn",
    website: "https://warbrokvarn.se",
    order_terms: "Minimum order 500 SEK. Delivery within 5 business days.",
    description: "Local grain mill producing organic flour and cereals.",
    createdAt: BigInt(1700000000000000000),
  },
  {
    id: BigInt(2),
    name: "Österlen Eko",
    website: "https://osterlenek.se",
    order_terms: "Case orders only. Minimum 3 cases per delivery.",
    description: "Organic vegetables and herbs from Österlen.",
    createdAt: BigInt(1700000000000000000),
  },
];

const mockProducts: ProductPublic[] = [
  {
    id: BigInt(1),
    supplier_id: BigInt(1),
    article_number: "WK-001",
    name: "Whole Wheat Flour",
    brand: "Warbro",
    product_group: "Flour",
    units_per_package: BigInt(1),
    unit_splittable: true,
    unit_volume_weight: 20,
    unit_measure: UnitMeasure.kg,
    price_per_unit_excl_tax: 180,
    tax_rate: 0.12,
    price_per_unit_incl_tax: 201.6,
    price_per_package_excl_tax: 180,
    price_per_package_incl_tax: 201.6,
    comparison_price_incl_tax: 10.08,
    unavailable: false,
    createdAt: BigInt(1700000000000000000),
  },
  {
    id: BigInt(2),
    supplier_id: BigInt(1),
    article_number: "WK-002",
    name: "Rye Flour",
    brand: "Warbro",
    product_group: "Flour",
    units_per_package: BigInt(6),
    unit_splittable: false,
    unit_volume_weight: 2,
    unit_measure: UnitMeasure.kg,
    price_per_unit_excl_tax: 45,
    tax_rate: 0.12,
    price_per_unit_incl_tax: 50.4,
    price_per_package_excl_tax: 270,
    price_per_package_incl_tax: 302.4,
    comparison_price_incl_tax: 25.2,
    unavailable: false,
    createdAt: BigInt(1700000000000000000),
  },
  {
    id: BigInt(3),
    supplier_id: BigInt(1),
    article_number: "WK-003",
    name: "Oat Flakes",
    brand: "Warbro",
    product_group: "Cereals",
    units_per_package: BigInt(1),
    unit_splittable: false,
    unit_volume_weight: 5,
    unit_measure: UnitMeasure.kg,
    price_per_unit_excl_tax: 85,
    tax_rate: 0.12,
    price_per_unit_incl_tax: 95.2,
    price_per_package_excl_tax: 85,
    price_per_package_incl_tax: 95.2,
    comparison_price_incl_tax: 19.04,
    unavailable: false,
    createdAt: BigInt(1700000000000000000),
  },
  {
    id: BigInt(4),
    supplier_id: BigInt(1),
    article_number: "WK-004",
    name: "Spelt Flour",
    brand: "Warbro",
    product_group: "Flour",
    units_per_package: BigInt(1),
    unit_splittable: true,
    unit_volume_weight: 10,
    unit_measure: UnitMeasure.kg,
    price_per_unit_excl_tax: 120,
    tax_rate: 0.12,
    price_per_unit_incl_tax: 134.4,
    price_per_package_excl_tax: 120,
    price_per_package_incl_tax: 134.4,
    comparison_price_incl_tax: 13.44,
    unavailable: false,
    createdAt: BigInt(1700000000000000000),
  },
];

const mockOrders: OrderPublic[] = [
  {
    id: BigInt(1),
    supplierId: BigInt(1),
    description: "Warbro Kvarn September 2026",
    closed: false,
    closingDate: "2026-09-25",
    shippingCost: 350,
    paymentInfo: "Swish to 123-456 78 90 within 3 days of confirmation.",
    pickupInfo: "Pickup at Kulturhuset, Storgatan 12, Saturday 4 Oct 10-12.",
    moreInfoUrl: "https://example.com/order-info",
    coordinatorId: adminPrincipal,
    createdAt: BigInt(1700000000000000000),
  },
  {
    id: BigInt(2),
    supplierId: BigInt(2),
    description: "Österlen Eko August 2026",
    closed: true,
    closingDate: "2026-08-15",
    shippingCost: 200,
    createdAt: BigInt(1700000000000000000),
  },
];

const mockOrderItems: OrderItemPublic[] = [
  {
    id: BigInt(1),
    orderId: BigInt(1),
    productId: BigInt(1),
    userId: mockPrincipal,
    quantity: 0.5,
    status: OrderItemStatus.active,
    createdAt: BigInt(1700000000000000000),
    modifiedAt: BigInt(1700000000000000000),
  },
  {
    id: BigInt(2),
    orderId: BigInt(1),
    productId: BigInt(2),
    userId: mockPrincipal,
    quantity: 3,
    status: OrderItemStatus.active,
    createdAt: BigInt(1700000000000000000),
    modifiedAt: BigInt(1700000000000000000),
  },
  {
    id: BigInt(3),
    orderId: BigInt(1),
    productId: BigInt(3),
    userId: mockPrincipal,
    quantity: 2,
    status: OrderItemStatus.active,
    createdAt: BigInt(1700000000000000000),
    modifiedAt: BigInt(1700000000000000000),
  },
];

const mockOrderSummaries: OrderSummary[] = [
  {
    orderId: BigInt(1),
    productId: BigInt(1),
    totalUnitsOrdered: 0.5,
    unitsMissingForFullPackage: 0,
    packagesToOrder: BigInt(1),
    lineTotalExclTax: 180,
    lineTotalInclTax: 201.6,
    orderableAsIs: true,
    activeOrderersCount: BigInt(1),
  },
  {
    orderId: BigInt(1),
    productId: BigInt(2),
    totalUnitsOrdered: 4,
    unitsMissingForFullPackage: 2,
    packagesToOrder: BigInt(1),
    lineTotalExclTax: 270,
    lineTotalInclTax: 302.4,
    orderableAsIs: false,
    activeOrderersCount: BigInt(2),
  },
  {
    orderId: BigInt(1),
    productId: BigInt(3),
    totalUnitsOrdered: 3,
    unitsMissingForFullPackage: 0,
    packagesToOrder: BigInt(3),
    lineTotalExclTax: 255,
    lineTotalInclTax: 285.6,
    orderableAsIs: true,
    activeOrderersCount: BigInt(3),
  },
];

// ─── Mock messages ─────────────────────────────────────────────────────────────

let nextMessageId = BigInt(3);
const mockMessages: MockMessage[] = [
  {
    id: BigInt(1),
    orderId: BigInt(1),
    subject: "Rye Flour still needs 2 more units — can anyone add?",
    body: "Hi everyone! We are 2 units short of a full case of Rye Flour (WK-002). If you were thinking of ordering any, now is the perfect time. We close the order on the 25th.",
    authorId: adminPrincipal,
    createdAt: BigInt(1717080000000000000),
  },
  {
    id: BigInt(2),
    orderId: BigInt(1),
    subject: "Order closes September 25 — last chance to add items",
    body: "Just a reminder that this group order closes on September 25th. Review your share and add any last-minute items before the deadline. After closing, confirmations will be sent out.",
    authorId: adminPrincipal,
    createdAt: BigInt(1717166400000000000),
  },
];

export const mockBackend = {
  registerOrGetUser: async () => ({ __kind__: "existingUser", existingUser: mockUser }),
  getMe: async () => mockUser,
  isAdmin: async () => false,
  updateProfile: async (name, email, phone) => ({
    __kind__: "ok",
    ok: { ...mockUser, name, email, phone },
  }),

  listSuppliers: async () => mockSuppliers,
  getSupplier: async (id) => mockSuppliers.find((s) => s.id === id) ?? null,
  createSupplier: async (input) => ({
    __kind__: "ok",
    ok: { id: BigInt(99), ...input, order_terms: input.order_terms, description: input.description, website: input.website, createdAt: BigInt(Date.now()) },
  }),
  updateSupplier: async (id, input) => ({
    __kind__: "ok",
    ok: { id, ...input, order_terms: input.order_terms, description: input.description, website: input.website, createdAt: BigInt(Date.now()) },
  }),
  deleteSupplier: async () => ({ __kind__: "ok", ok: null }),

  listProducts: async () => mockProducts,
  listProductsBySupplier: async (supplierId) => mockProducts.filter((p) => p.supplier_id === supplierId),
  getProduct: async (id) => mockProducts.find((p) => p.id === id) ?? null,
  createProduct: async (input) => ({
    __kind__: "ok",
    ok: {
      id: BigInt(99),
      ...input,
      price_per_unit_incl_tax: input.price_per_unit_excl_tax * (1 + input.tax_rate),
      price_per_package_excl_tax: input.price_per_unit_excl_tax * Number(input.units_per_package),
      price_per_package_incl_tax: input.price_per_unit_excl_tax * Number(input.units_per_package) * (1 + input.tax_rate),
      comparison_price_incl_tax: (input.price_per_unit_excl_tax * (1 + input.tax_rate)) / input.unit_volume_weight,
      createdAt: BigInt(Date.now()),
    },
  }),
  updateProduct: async (id, input) => ({
    __kind__: "ok",
    ok: {
      id,
      supplier_id: BigInt(1),
      ...input,
      price_per_unit_incl_tax: input.price_per_unit_excl_tax * (1 + input.tax_rate),
      price_per_package_excl_tax: input.price_per_unit_excl_tax * Number(input.units_per_package),
      price_per_package_incl_tax: input.price_per_unit_excl_tax * Number(input.units_per_package) * (1 + input.tax_rate),
      comparison_price_incl_tax: (input.price_per_unit_excl_tax * (1 + input.tax_rate)) / input.unit_volume_weight,
      createdAt: BigInt(Date.now()),
    },
  }),
  deleteProduct: async () => ({ __kind__: "ok", ok: null }),

  listOrders: async () => mockOrders,
  listOpenOrders: async () => mockOrders.filter((o) => !o.closed),
  getOrder: async (id) => mockOrders.find((o) => o.id === id) ?? null,
  createOrder: async (input) => ({
    __kind__: "ok",
    ok: { id: BigInt(99), ...input, closed: false, createdAt: BigInt(Date.now()) },
  }),
  updateOrder: async (id, input) => ({
    __kind__: "ok",
    ok: { ...mockOrders[0], id, ...input },
  }),
  closeOrder: async (id) => ({
    __kind__: "ok",
    ok: { ...mockOrders[0], id, closed: true },
  }),
  reopenOrder: async (id) => ({
    __kind__: "ok",
    ok: { ...mockOrders[0], id, closed: false },
  }),
  deleteOrder: async () => ({ __kind__: "ok", ok: null }),

  listMyOrderItems: async () => mockOrderItems,
  listAllOrderItems: async () => mockOrderItems,
  addOrderItem: async (input) => ({
    __kind__: "ok",
    ok: {
      id: BigInt(99),
      orderId: input.orderId,
      productId: input.productId,
      userId: mockPrincipal,
      quantity: input.quantity,
      status: OrderItemStatus.active,
      createdAt: BigInt(Date.now()),
      modifiedAt: BigInt(Date.now()),
    },
  }),
  updateOrderItem: async (id, input) => ({
    __kind__: "ok",
    ok: {
      ...mockOrderItems[0],
      id,
      quantity: input.quantity,
      modifiedAt: BigInt(Date.now()),
    },
  }),
  deleteOrderItem: async () => ({ __kind__: "ok", ok: null }),
  removeOrderItemByAdmin: async (id, input) => ({
    __kind__: "ok",
    ok: {
      ...mockOrderItems[0],
      id,
      status: OrderItemStatus.removed_by_admin,
      removedReason: input.reason,
      removedAt: BigInt(Date.now()),
      removedByUserId: adminPrincipal,
    },
  }),

  getOrderSummaries: async () => mockOrderSummaries,

  // ─── Phase 4: Confirmations ────────────────────────────────────────────────
  generateOrderConfirmations: async (_orderId) => ({ __kind__: "ok", ok: BigInt(1) }),
  listMyConfirmations: async (): Promise<OrderConfirmation[]> => [],
  getConfirmation: async (_id): Promise<OrderConfirmation | null> => null,
  listOrderConfirmations: async (_orderId): Promise<OrderConfirmation[]> => [],
  listParticipantSummary: async (_orderId) => [],
  listRemovedItems: async (_orderId): Promise<RemovedItemAudit[]> => [],

  // ─── Phase 5: Messages ─────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  createMessage: async (args: any) => {
    const msg: MockMessage = {
      id: nextMessageId++,
      orderId: args.orderId,
      subject: args.subject,
      body: args.body,
      authorId: adminPrincipal,
      createdAt: BigInt(Date.now()) * BigInt(1_000_000),
    };
    mockMessages.push(msg);
    return { __kind__: "ok", ok: msg };
  },
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  listOrderMessages: async (orderId: any) =>
    mockMessages.filter((m) => m.orderId === orderId),
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  deleteMessage: async (id: any) => {
    const idx = mockMessages.findIndex((m) => m.id === id);
    if (idx === -1) return { __kind__: "err", err: "Message not found" };
    mockMessages.splice(idx, 1);
    return { __kind__: "ok" };
  },
};
