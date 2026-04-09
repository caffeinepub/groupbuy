import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface OrderSummary {
    totalUnitsOrdered: number;
    lineTotalInclTax: number;
    unitsMissingForFullPackage: number;
    packagesToOrder: bigint;
    productId: bigint;
    activeOrderersCount: bigint;
    lineTotalExclTax: number;
    orderId: bigint;
    orderableAsIs: boolean;
}
export interface UserPublic {
    id: Principal;
    name: string;
    createdAt: bigint;
    role: Role;
    email: string;
    phone: string;
}
export interface ProductPublic {
    id: bigint;
    price_per_package_excl_tax: number;
    supplier_id: bigint;
    units_per_package: bigint;
    image_url?: string;
    price_per_unit_excl_tax: number;
    unit_splittable: boolean;
    name: string;
    createdAt: bigint;
    price_per_package_incl_tax: number;
    unit_measure: UnitMeasure;
    product_url?: string;
    article_number: string;
    price_per_unit_incl_tax: number;
    comparison_price_incl_tax: number;
    tax_rate: number;
    brand?: string;
    product_group: string;
    unit_volume_weight: number;
    unavailable: boolean;
}
export type ConfirmationResult = {
    __kind__: "ok";
    ok: bigint;
} | {
    __kind__: "err";
    err: string;
};
export interface OrderItemPublic {
    id: bigint;
    status: OrderItemStatus;
    modifiedAt: bigint;
    userId: Principal;
    createdAt: bigint;
    productId: bigint;
    orderId: bigint;
    removedReason?: string;
    quantity: number;
    removedAt?: bigint;
    removedByUserId?: Principal;
}
export type ProductResult = {
    __kind__: "ok";
    ok: ProductPublic;
} | {
    __kind__: "err";
    err: string;
};
export interface RemovedItemAudit {
    userName: string;
    orderItemId: bigint;
    userId: Principal;
    removedByUserName?: string;
    productId: bigint;
    productName: string;
    removedReason?: string;
    quantity: number;
    removedAt?: bigint;
    removedByUserId?: Principal;
}
export interface OrderPublic {
    id: bigint;
    closed: boolean;
    createdAt: bigint;
    description: string;
    coordinatorId?: Principal;
    shippingCost?: number;
    moreInfoUrl?: string;
    pickupInfo?: string;
    closingDate: string;
    paymentInfo?: string;
    supplierId: bigint;
}
export interface UpdateProductInput {
    units_per_package: bigint;
    image_url?: string;
    price_per_unit_excl_tax: number;
    unit_splittable: boolean;
    name: string;
    unit_measure: UnitMeasure;
    product_url?: string;
    article_number: string;
    tax_rate: number;
    brand?: string;
    product_group: string;
    unit_volume_weight: number;
    unavailable: boolean;
}
export interface UpdateOrderItemInput {
    quantity: number;
}
export interface SupplierPublic {
    id: bigint;
    order_terms?: string;
    name: string;
    createdAt: bigint;
    description?: string;
    website?: string;
}
export interface UpdateSupplierInput {
    order_terms?: string;
    name: string;
    description?: string;
    website?: string;
}
export type RegisterResult = {
    __kind__: "existingUser";
    existingUser: UserPublic;
} | {
    __kind__: "newUser";
    newUser: null;
};
export interface CreateMessageArgs {
    subject: string;
    body: string;
    orderId: bigint;
}
export type OrderItemResult = {
    __kind__: "ok";
    ok: OrderItemPublic;
} | {
    __kind__: "err";
    err: string;
};
export interface CreateOrderInput {
    description: string;
    coordinatorId?: Principal;
    shippingCost?: number;
    moreInfoUrl?: string;
    pickupInfo?: string;
    closingDate: string;
    paymentInfo?: string;
    supplierId: bigint;
}
export interface OrderConfirmation {
    id: bigint;
    confirmationText: string;
    userId: Principal;
    createdAt: bigint;
    orderId: bigint;
}
export type UpdateResult = {
    __kind__: "ok";
    ok: UserPublic;
} | {
    __kind__: "err";
    err: string;
};
export interface UpdateOrderInput {
    closed?: boolean;
    description?: string;
    coordinatorId?: Principal;
    shippingCost?: number;
    moreInfoUrl?: string;
    pickupInfo?: string;
    closingDate?: string;
    paymentInfo?: string;
}
export type MessageResult = {
    __kind__: "ok";
    ok: MessagePublic;
} | {
    __kind__: "err";
    err: string;
};
export interface MessagePublic {
    id: bigint;
    subject: string;
    authorId: Principal;
    body: string;
    createdAt: bigint;
    orderId: bigint;
}
export type OrderResult = {
    __kind__: "ok";
    ok: OrderPublic;
} | {
    __kind__: "err";
    err: string;
};
export interface RemoveOrderItemInput {
    reason?: string;
}
export interface ParticipantSummary {
    userName: string;
    userId: Principal;
    totalDue: number;
    items: Array<ParticipantItemSummary>;
    shippingShare: number;
}
export interface CreateProductInput {
    supplier_id: bigint;
    units_per_package: bigint;
    image_url?: string;
    price_per_unit_excl_tax: number;
    unit_splittable: boolean;
    name: string;
    unit_measure: UnitMeasure;
    product_url?: string;
    article_number: string;
    tax_rate: number;
    brand?: string;
    product_group: string;
    unit_volume_weight: number;
    unavailable: boolean;
}
export interface CreateOrderItemInput {
    productId: bigint;
    orderId: bigint;
    quantity: number;
}
export type SupplierResult = {
    __kind__: "ok";
    ok: SupplierPublic;
} | {
    __kind__: "err";
    err: string;
};
export interface CreateSupplierInput {
    order_terms?: string;
    name: string;
    description?: string;
    website?: string;
}
export interface ParticipantItemSummary {
    lineTotalInclTax: number;
    productName: string;
    quantity: number;
}
export enum OrderItemStatus {
    active = "active",
    removed_by_admin = "removed_by_admin"
}
export enum Role {
    admin = "admin",
    user = "user"
}
export enum UnitMeasure {
    g = "g",
    l = "l",
    cl = "cl",
    kg = "kg",
    ml = "ml",
    pcs = "pcs"
}
export interface backendInterface {
    addOrderItem(input: CreateOrderItemInput): Promise<OrderItemResult>;
    closeOrder(id: bigint): Promise<OrderResult>;
    createMessage(args: CreateMessageArgs): Promise<MessageResult>;
    createOrder(input: CreateOrderInput): Promise<OrderResult>;
    createProduct(input: CreateProductInput): Promise<ProductResult>;
    createSupplier(input: CreateSupplierInput): Promise<SupplierResult>;
    deleteMessage(id: bigint): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteOrder(id: bigint): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteOrderItem(id: bigint): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteProduct(id: bigint): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteSupplier(id: bigint): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    generateOrderConfirmations(orderId: bigint): Promise<ConfirmationResult>;
    getConfirmation(id: bigint): Promise<OrderConfirmation | null>;
    getMe(): Promise<UserPublic | null>;
    getOrder(id: bigint): Promise<OrderPublic | null>;
    getOrderSummaries(orderId: bigint): Promise<Array<OrderSummary>>;
    getProduct(id: bigint): Promise<ProductPublic | null>;
    getSupplier(id: bigint): Promise<SupplierPublic | null>;
    importProducts(inputs: Array<CreateProductInput>): Promise<{
        __kind__: "ok";
        ok: {
            errors: Array<[bigint, string]>;
            successCount: bigint;
        };
    } | {
        __kind__: "err";
        err: string;
    }>;
    importSuppliers(inputs: Array<CreateSupplierInput>): Promise<{
        __kind__: "ok";
        ok: {
            errors: Array<[bigint, string]>;
            createdIds: Array<bigint>;
            successCount: bigint;
        };
    } | {
        __kind__: "err";
        err: string;
    }>;
    isAdmin(): Promise<boolean>;
    listAllOrderItems(orderId: bigint): Promise<Array<OrderItemPublic>>;
    listMyConfirmations(): Promise<Array<OrderConfirmation>>;
    listMyOrderItems(orderId: bigint): Promise<Array<OrderItemPublic>>;
    listOpenOrders(): Promise<Array<OrderPublic>>;
    listOrderConfirmations(orderId: bigint): Promise<Array<OrderConfirmation>>;
    listOrderMessages(orderId: bigint): Promise<Array<MessagePublic>>;
    listOrders(): Promise<Array<OrderPublic>>;
    listParticipantSummary(orderId: bigint): Promise<Array<ParticipantSummary>>;
    listProducts(supplierId: bigint | null): Promise<Array<ProductPublic>>;
    listProductsBySupplier(supplierId: bigint): Promise<Array<ProductPublic>>;
    listRemovedItems(orderId: bigint): Promise<Array<RemovedItemAudit>>;
    listSuppliers(): Promise<Array<SupplierPublic>>;
    registerOrGetUser(): Promise<RegisterResult>;
    removeOrderItemByAdmin(id: bigint, input: RemoveOrderItemInput): Promise<OrderItemResult>;
    reopenOrder(id: bigint): Promise<OrderResult>;
    updateOrder(id: bigint, input: UpdateOrderInput): Promise<OrderResult>;
    updateOrderItem(id: bigint, input: UpdateOrderItemInput): Promise<OrderItemResult>;
    updateProduct(id: bigint, input: UpdateProductInput): Promise<ProductResult>;
    updateProfile(name: string, email: string, phone: string): Promise<UpdateResult>;
    updateSupplier(id: bigint, input: UpdateSupplierInput): Promise<SupplierResult>;
}
