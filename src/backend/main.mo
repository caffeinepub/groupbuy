import Types "types";
import SupplierTypes "types/suppliers";
import ProductTypes "types/products";
import OrderTypes "types/orders";
import MessageTypes "types/messages";
import UsersMixin "mixins/users-api";
import SuppliersMixin "mixins/suppliers-api";
import ProductsMixin "mixins/products-api";
import OrdersMixin "mixins/orders-api";
import MessagesMixin "mixins/messages-api";
import ImportMixin "mixins/import-api";
import Map "mo:core/Map";
import Principal "mo:core/Principal";

actor {
  let users = Map.empty<Principal, Types.User>();
  let suppliers = Map.empty<Nat, SupplierTypes.Supplier>();
  let products = Map.empty<Nat, ProductTypes.Product>();
  let orders = Map.empty<Nat, OrderTypes.Order>();
  let orderItems = Map.empty<Nat, OrderTypes.OrderItem>();
  let orderConfirmations = Map.empty<Nat, OrderTypes.OrderConfirmation>();
  let messages = Map.empty<Nat, MessageTypes.Message>();
  let nextSupplierId = { var value : Nat = 0 };
  let nextProductId = { var value : Nat = 0 };
  let nextOrderId = { var value : Nat = 0 };
  let nextOrderItemId = { var value : Nat = 0 };
  let nextConfirmationId = { var value : Nat = 0 };
  let nextMessageId = { var value : Nat = 0 };

  include UsersMixin(users);
  include SuppliersMixin(users, suppliers, nextSupplierId);
  include ProductsMixin(users, suppliers, products, nextProductId);
  include OrdersMixin(users, suppliers, products, orders, orderItems, orderConfirmations, nextOrderId, nextOrderItemId, nextConfirmationId);
  include MessagesMixin(users, messages, nextMessageId);
  include ImportMixin(users, suppliers, products, nextSupplierId, nextProductId);
};
