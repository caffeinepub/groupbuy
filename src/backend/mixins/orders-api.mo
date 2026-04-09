import Types "../types";
import OrderTypes "../types/orders";
import ProductTypes "../types/products";
import SupplierTypes "../types/suppliers";
import Orders "../lib/Orders";
import Users "../lib/Users";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

mixin (
  users : Map.Map<Principal, Types.User>,
  suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
  products : Map.Map<Nat, ProductTypes.Product>,
  orders : Map.Map<Nat, OrderTypes.Order>,
  orderItems : Map.Map<Nat, OrderTypes.OrderItem>,
  orderConfirmations : Map.Map<Nat, OrderTypes.OrderConfirmation>,
  nextOrderId : { var value : Nat },
  nextOrderItemId : { var value : Nat },
  nextConfirmationId : { var value : Nat },
) {

  // ── Admin: Order CRUD ──────────────────────────────────────────────

  public shared ({ caller }) func createOrder(input : OrderTypes.CreateOrderInput) : async OrderTypes.OrderResult {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Orders.createOrder(orders, suppliers, nextOrderId, input, Time.now());
  };

  public shared ({ caller }) func updateOrder(id : Nat, input : OrderTypes.UpdateOrderInput) : async OrderTypes.OrderResult {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Orders.updateOrder(orders, id, input);
  };

  public shared ({ caller }) func deleteOrder(id : Nat) : async { #ok; #err : Text } {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Orders.deleteOrder(orders, orderItems, id);
  };

  public shared ({ caller }) func closeOrder(id : Nat) : async OrderTypes.OrderResult {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    let result = Orders.closeOrder(orders, id);
    switch (result) {
      case (#ok(_)) {
        // Auto-generate confirmations on close
        ignore Orders.generateConfirmations(
          orders, orderItems, products, suppliers, users,
          orderConfirmations, nextConfirmationId, id, Time.now()
        );
      };
      case (#err(_)) {};
    };
    result;
  };

  public shared ({ caller }) func reopenOrder(id : Nat) : async OrderTypes.OrderResult {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Orders.reopenOrder(orders, id);
  };

  public query func listOrders() : async [OrderTypes.OrderPublic] {
    Orders.listOrders(orders);
  };

  public query func getOrder(id : Nat) : async ?OrderTypes.OrderPublic {
    Orders.getOrder(orders, id);
  };

  // ── Shared (authenticated): Open orders ───────────────────────────

  public query func listOpenOrders() : async [OrderTypes.OrderPublic] {
    Orders.listOpenOrders(orders);
  };

  // ── User: Order items ─────────────────────────────────────────────

  public shared ({ caller }) func addOrderItem(input : OrderTypes.CreateOrderItemInput) : async OrderTypes.OrderItemResult {
    Orders.addOrderItem(orders, products, orderItems, nextOrderItemId, caller, input, Time.now());
  };

  public shared ({ caller }) func updateOrderItem(id : Nat, input : OrderTypes.UpdateOrderItemInput) : async OrderTypes.OrderItemResult {
    Orders.updateOrderItem(orders, products, orderItems, caller, id, input, Time.now());
  };

  public shared ({ caller }) func deleteOrderItem(id : Nat) : async { #ok; #err : Text } {
    Orders.deleteOrderItem(orders, orderItems, caller, id);
  };

  public query ({ caller }) func listMyOrderItems(orderId : Nat) : async [OrderTypes.OrderItemPublic] {
    Orders.listMyOrderItems(orderItems, products, caller, orderId);
  };

  // ── Admin: Order item management ──────────────────────────────────

  public query ({ caller }) func listAllOrderItems(orderId : Nat) : async [OrderTypes.OrderItemPublic] {
    Orders.listAllOrderItems(orderItems, orderId);
  };

  public shared ({ caller }) func removeOrderItemByAdmin(id : Nat, input : OrderTypes.RemoveOrderItemInput) : async OrderTypes.OrderItemResult {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Orders.removeOrderItemByAdmin(orders, orderItems, caller, id, input, Time.now());
  };

  // ── Shared (authenticated): Summaries ─────────────────────────────

  public query func getOrderSummaries(orderId : Nat) : async [OrderTypes.OrderSummary] {
    Orders.getOrderSummaries(orders, orderItems, products, orderId);
  };

  // ── Phase 4: Confirmations ─────────────────────────────────────────

  public query ({ caller }) func listMyConfirmations() : async [OrderTypes.OrderConfirmation] {
    Orders.listMyConfirmations(orderConfirmations, caller);
  };

  public query ({ caller }) func listOrderConfirmations(orderId : Nat) : async [OrderTypes.OrderConfirmation] {
    if (not Users.checkAdmin(users, caller)) {
      return [];
    };
    Orders.listOrderConfirmations(orderConfirmations, orderId);
  };

  public query ({ caller }) func getConfirmation(id : Nat) : async ?OrderTypes.OrderConfirmation {
    let isAdmin = Users.checkAdmin(users, caller);
    Orders.getConfirmation(orderConfirmations, id, caller, isAdmin);
  };

  public shared ({ caller }) func generateOrderConfirmations(orderId : Nat) : async OrderTypes.ConfirmationResult {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Orders.generateConfirmations(
      orders, orderItems, products, suppliers, users,
      orderConfirmations, nextConfirmationId, orderId, Time.now()
    );
  };

  // ── Phase 4: Admin summary views ───────────────────────────────────

  public query ({ caller }) func listParticipantSummary(orderId : Nat) : async [OrderTypes.ParticipantSummary] {
    if (not Users.checkAdmin(users, caller)) {
      return [];
    };
    Orders.listParticipantSummary(orders, orderItems, products, users, orderId);
  };

  public query ({ caller }) func listRemovedItems(orderId : Nat) : async [OrderTypes.RemovedItemAudit] {
    if (not Users.checkAdmin(users, caller)) {
      return [];
    };
    Orders.listRemovedItems(orderItems, products, users, orderId);
  };

};
