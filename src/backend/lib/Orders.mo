import Types "../types";
import OrderTypes "../types/orders";
import ProductTypes "../types/products";
import SupplierTypes "../types/suppliers";
import Map "mo:core/Map";
import Set "mo:core/Set";
import Float "mo:core/Float";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import List "mo:core/List";

module {
  public type Order = OrderTypes.Order;
  public type OrderPublic = OrderTypes.OrderPublic;
  public type OrderItem = OrderTypes.OrderItem;
  public type OrderItemPublic = OrderTypes.OrderItemPublic;
  public type OrderSummary = OrderTypes.OrderSummary;

  public func toPublicOrder(o : Order) : OrderPublic {
    {
      id = o.id;
      supplierId = o.supplierId;
      description = o.description;
      closed = o.closed;
      shippingCost = o.shippingCost;
      closingDate = o.closingDate;
      paymentInfo = o.paymentInfo;
      pickupInfo = o.pickupInfo;
      moreInfoUrl = o.moreInfoUrl;
      coordinatorId = o.coordinatorId;
      createdAt = o.createdAt;
    };
  };

  public func toPublicOrderItem(item : OrderItem) : OrderItemPublic {
    {
      id = item.id;
      orderId = item.orderId;
      productId = item.productId;
      userId = item.userId;
      quantity = item.quantity;
      createdAt = item.createdAt;
      modifiedAt = item.modifiedAt;
      status = item.status;
      removedReason = item.removedReason;
      removedAt = item.removedAt;
      removedByUserId = item.removedByUserId;
    };
  };

  // Validate quantity against product rules
  func validateQuantity(product : ProductTypes.Product, quantity : Float) : ?Text {
    if (quantity <= 0.0) {
      return ?"Quantity must be greater than zero";
    };
    if (not product.unit_splittable) {
      // Must be a whole number
      if (Float.floor(quantity) != quantity) {
        return ?"Quantity must be a whole number for this product";
      };
    };
    null;
  };

  public func createOrder(
    orders : Map.Map<Nat, Order>,
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
    nextOrderId : { var value : Nat },
    input : OrderTypes.CreateOrderInput,
    now : Int,
  ) : OrderTypes.OrderResult {
    // Validate supplier exists
    switch (suppliers.get(input.supplierId)) {
      case null { return #err("Supplier not found") };
      case (?_) {};
    };
    let id = nextOrderId.value;
    nextOrderId.value += 1;
    let order : Order = {
      id;
      supplierId = input.supplierId;
      var description = input.description;
      var closed = false;
      var shippingCost = input.shippingCost;
      var closingDate = input.closingDate;
      var paymentInfo = input.paymentInfo;
      var pickupInfo = input.pickupInfo;
      var moreInfoUrl = input.moreInfoUrl;
      var coordinatorId = input.coordinatorId;
      createdAt = now;
    };
    orders.add(id, order);
    #ok(toPublicOrder(order));
  };

  public func updateOrder(
    orders : Map.Map<Nat, Order>,
    id : Nat,
    input : OrderTypes.UpdateOrderInput,
  ) : OrderTypes.OrderResult {
    switch (orders.get(id)) {
      case null { #err("Order not found") };
      case (?order) {
        switch (input.description) {
          case (?v) { order.description := v };
          case null {};
        };
        switch (input.closingDate) {
          case (?v) { order.closingDate := v };
          case null {};
        };
        switch (input.shippingCost) {
          case (?v) { order.shippingCost := ?v };
          case null {};
        };
        switch (input.paymentInfo) {
          case (?v) { order.paymentInfo := ?v };
          case null {};
        };
        switch (input.pickupInfo) {
          case (?v) { order.pickupInfo := ?v };
          case null {};
        };
        switch (input.moreInfoUrl) {
          case (?v) { order.moreInfoUrl := ?v };
          case null {};
        };
        switch (input.coordinatorId) {
          case (?v) { order.coordinatorId := ?v };
          case null {};
        };
        switch (input.closed) {
          case (?v) { order.closed := v };
          case null {};
        };
        #ok(toPublicOrder(order));
      };
    };
  };

  public func deleteOrder(
    orders : Map.Map<Nat, Order>,
    items : Map.Map<Nat, OrderItem>,
    id : Nat,
  ) : { #ok; #err : Text } {
    switch (orders.get(id)) {
      case null { #err("Order not found") };
      case (?_) {
        orders.remove(id);
        // Collect item keys to remove before mutating the map
        let keysToRemove = items.entries()
          .filter(func((_, item) : (Nat, OrderItem)) : Bool { item.orderId == id })
          .map(func((k, _) : (Nat, OrderItem)) : Nat { k })
          .toArray();
        for (k in keysToRemove.values()) {
          items.remove(k);
        };
        #ok;
      };
    };
  };

  public func closeOrder(
    orders : Map.Map<Nat, Order>,
    id : Nat,
  ) : OrderTypes.OrderResult {
    switch (orders.get(id)) {
      case null { #err("Order not found") };
      case (?order) {
        order.closed := true;
        #ok(toPublicOrder(order));
      };
    };
  };

  public func reopenOrder(
    orders : Map.Map<Nat, Order>,
    id : Nat,
  ) : OrderTypes.OrderResult {
    switch (orders.get(id)) {
      case null { #err("Order not found") };
      case (?order) {
        order.closed := false;
        #ok(toPublicOrder(order));
      };
    };
  };

  public func listOrders(
    orders : Map.Map<Nat, Order>,
  ) : [OrderPublic] {
    orders.values()
      .map(func(o : Order) : OrderPublic { toPublicOrder(o) })
      .toArray();
  };

  public func getOrder(
    orders : Map.Map<Nat, Order>,
    id : Nat,
  ) : ?OrderPublic {
    switch (orders.get(id)) {
      case null { null };
      case (?o) { ?toPublicOrder(o) };
    };
  };

  public func listOpenOrders(
    orders : Map.Map<Nat, Order>,
  ) : [OrderPublic] {
    orders.values()
      .filter(func(o : Order) : Bool { not o.closed })
      .map(func(o : Order) : OrderPublic { toPublicOrder(o) })
      .toArray();
  };

  public func addOrderItem(
    orders : Map.Map<Nat, Order>,
    products : Map.Map<Nat, ProductTypes.Product>,
    items : Map.Map<Nat, OrderItem>,
    nextItemId : { var value : Nat },
    caller : Principal,
    input : OrderTypes.CreateOrderItemInput,
    now : Int,
  ) : OrderTypes.OrderItemResult {
    // Order must exist and be open
    let order = switch (orders.get(input.orderId)) {
      case null { return #err("Order not found") };
      case (?o) { o };
    };
    if (order.closed) {
      return #err("Order is closed");
    };
    // Product must exist
    let product = switch (products.get(input.productId)) {
      case null { return #err("Product not found") };
      case (?p) { p };
    };
    // Product must belong to the order's supplier
    if (product.supplier_id != order.supplierId) {
      return #err("Product does not belong to this order's supplier");
    };
    // Product must not be unavailable
    if (product.unavailable) {
      return #err("Product is unavailable");
    };
    // Validate quantity
    switch (validateQuantity(product, input.quantity)) {
      case (?errMsg) { return #err(errMsg) };
      case null {};
    };
    let id = nextItemId.value;
    nextItemId.value += 1;
    let item : OrderItem = {
      id;
      orderId = input.orderId;
      productId = input.productId;
      userId = caller;
      var quantity = input.quantity;
      createdAt = now;
      var modifiedAt = now;
      var status = #active;
      var removedReason = null;
      var removedAt = null;
      var removedByUserId = null;
    };
    items.add(id, item);
    #ok(toPublicOrderItem(item));
  };

  public func updateOrderItem(
    orders : Map.Map<Nat, Order>,
    products : Map.Map<Nat, ProductTypes.Product>,
    items : Map.Map<Nat, OrderItem>,
    caller : Principal,
    id : Nat,
    input : OrderTypes.UpdateOrderItemInput,
    now : Int,
  ) : OrderTypes.OrderItemResult {
    let item = switch (items.get(id)) {
      case null { return #err("Order item not found") };
      case (?i) { i };
    };
    // Caller must own the item
    if (not Principal.equal(item.userId, caller)) {
      return #err("Not authorized to modify this item");
    };
    // Order must be open
    let order = switch (orders.get(item.orderId)) {
      case null { return #err("Order not found") };
      case (?o) { o };
    };
    if (order.closed) {
      return #err("Order is closed");
    };
    // Validate quantity
    let product = switch (products.get(item.productId)) {
      case null { return #err("Product not found") };
      case (?p) { p };
    };
    switch (validateQuantity(product, input.quantity)) {
      case (?errMsg) { return #err(errMsg) };
      case null {};
    };
    item.quantity := input.quantity;
    item.modifiedAt := now;
    #ok(toPublicOrderItem(item));
  };

  public func deleteOrderItem(
    orders : Map.Map<Nat, Order>,
    items : Map.Map<Nat, OrderItem>,
    caller : Principal,
    id : Nat,
  ) : { #ok; #err : Text } {
    let item = switch (items.get(id)) {
      case null { return #err("Order item not found") };
      case (?i) { i };
    };
    // Caller must own the item
    if (not Principal.equal(item.userId, caller)) {
      return #err("Not authorized to delete this item");
    };
    // Order must be open
    let order = switch (orders.get(item.orderId)) {
      case null { return #err("Order not found") };
      case (?o) { o };
    };
    if (order.closed) {
      return #err("Order is closed");
    };
    items.remove(id);
    #ok;
  };

  public func listMyOrderItems(
    items : Map.Map<Nat, OrderItem>,
    _products : Map.Map<Nat, ProductTypes.Product>,
    caller : Principal,
    orderId : Nat,
  ) : [OrderItemPublic] {
    items.values()
      .filter(func(item : OrderItem) : Bool {
        item.orderId == orderId and Principal.equal(item.userId, caller)
      })
      .map(func(item : OrderItem) : OrderItemPublic { toPublicOrderItem(item) })
      .toArray();
  };

  public func listAllOrderItems(
    items : Map.Map<Nat, OrderItem>,
    orderId : Nat,
  ) : [OrderItemPublic] {
    items.values()
      .filter(func(item : OrderItem) : Bool { item.orderId == orderId })
      .map(func(item : OrderItem) : OrderItemPublic { toPublicOrderItem(item) })
      .toArray();
  };

  public func removeOrderItemByAdmin(
    _orders : Map.Map<Nat, Order>,
    items : Map.Map<Nat, OrderItem>,
    adminId : Principal,
    id : Nat,
    input : OrderTypes.RemoveOrderItemInput,
    now : Int,
  ) : OrderTypes.OrderItemResult {
    let item = switch (items.get(id)) {
      case null { return #err("Order item not found") };
      case (?i) { i };
    };
    item.status := #removed_by_admin;
    item.removedReason := input.reason;
    item.removedAt := ?now;
    item.removedByUserId := ?adminId;
    item.modifiedAt := now;
    #ok(toPublicOrderItem(item));
  };

  // Format a Float to 2 decimal places as text
  func formatFloat(f : Float) : Text {
    let rounded = Float.nearest(f * 100.0) / 100.0;
    let intPart = Int.abs(Float.trunc(rounded).toInt());
    let fracRaw = Int.abs(Float.nearest((rounded - Float.trunc(rounded)) * 100.0).toInt());
    let sign = if (f < 0.0) { "-" } else { "" };
    let fracStr = if (fracRaw < 10) { "0" # fracRaw.toText() } else { fracRaw.toText() };
    sign # intPart.toText() # "." # fracStr;
  };

  public func generateConfirmations(
    orders : Map.Map<Nat, Order>,
    items : Map.Map<Nat, OrderItem>,
    products : Map.Map<Nat, ProductTypes.Product>,
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
    users : Map.Map<Principal, Types.User>,
    confirmations : Map.Map<Nat, OrderTypes.OrderConfirmation>,
    nextConfirmationId : { var value : Nat },
    orderId : Nat,
    now : Int,
  ) : OrderTypes.ConfirmationResult {
    let order = switch (orders.get(orderId)) {
      case null { return #err("Order not found") };
      case (?o) { o };
    };
    let supplierName = switch (suppliers.get(order.supplierId)) {
      case null { "Unknown Supplier" };
      case (?s) { s.name };
    };

    // Collect all items for this order
    let orderItemsList = items.values()
      .filter(func(item : OrderItem) : Bool { item.orderId == orderId })
      .toArray();

    // Collect distinct user IDs with active items
    let activeUserSet = Set.empty<Principal>();
    for (item in orderItemsList.values()) {
      if (item.status == #active) {
        activeUserSet.add(item.userId);
      };
    };

    let activeUserCount = activeUserSet.size();
    let shippingShare : Float = switch (order.shippingCost) {
      case null { 0.0 };
      case (?cost) {
        if (activeUserCount == 0) { 0.0 } else { cost / activeUserCount.toFloat() };
      };
    };

    // For each user with any item (active or removed), generate a confirmation
    let allUserSet = Set.empty<Principal>();
    for (item in orderItemsList.values()) {
      allUserSet.add(item.userId);
    };

    var count = 0;
    for (userId in allUserSet.values()) {
      let userName = switch (users.get(userId)) {
        case null { userId.toText() };
        case (?u) { u.name };
      };

      let userItems = orderItemsList.filter(func(item : OrderItem) : Bool {
        Principal.equal(item.userId, userId)
      });

      let activeItems = userItems.filter(func(item : OrderItem) : Bool {
        item.status == #active
      });
      let removedItems = userItems.filter(func(item : OrderItem) : Bool {
        item.status == #removed_by_admin
      });

      // Compute user total from active items.
      // For splittable products, quantity is in native measure (e.g. kg).
      // Effective units = quantity / unit_volume_weight, then * price_per_unit.
      var userTotal : Float = 0.0;
      for (item in activeItems.values()) {
        switch (products.get(item.productId)) {
          case null {};
          case (?p) {
            let effectiveQty = if (p.unit_splittable and p.unit_volume_weight > 0.0) {
              item.quantity / p.unit_volume_weight
            } else {
              item.quantity
            };
            let lineTotal = Float.nearest(effectiveQty * p.price_per_unit_excl_tax * (1.0 + p.tax_rate));
            userTotal += lineTotal;
          };
        };
      };
      let hasActiveItems = activeItems.size() > 0;
      let userShippingShare = if (hasActiveItems) { shippingShare } else { 0.0 };
      userTotal += userShippingShare;

      // Build confirmation text
      var text = "ORDER CONFIRMATION\n";
      text #= "==================\n\n";
      text #= "Order: " # order.description # "\n";
      text #= "Supplier: " # supplierName # "\n";
      text #= "Closing Date: " # order.closingDate # "\n\n";

      // Active items table
      if (activeItems.size() > 0) {
        text #= "YOUR ITEMS\n";
        text #= "----------\n";
        for (item in activeItems.values()) {
          switch (products.get(item.productId)) {
            case null {};
            case (?p) {
              let priceInclTax = p.price_per_unit_excl_tax * (1.0 + p.tax_rate);
              let effectiveQty = if (p.unit_splittable and p.unit_volume_weight > 0.0) {
                item.quantity / p.unit_volume_weight
              } else {
                item.quantity
              };
              let lineTotal = Float.nearest(effectiveQty * priceInclTax);
              text #= p.name # " | Qty: " # formatFloat(item.quantity) # " | Unit price (incl. tax): " # formatFloat(priceInclTax) # " | Line total: " # formatFloat(lineTotal) # "\n";
            };
          };
        };
        text #= "\n";
      } else {
        text #= "No active items.\n\n";
      };

      // Removed items section
      if (removedItems.size() > 0) {
        text #= "REMOVED ITEMS\n";
        text #= "-------------\n";
        for (item in removedItems.values()) {
          switch (products.get(item.productId)) {
            case null {};
            case (?p) {
              let reasonText = switch (item.removedReason) {
                case null { "No reason given" };
                case (?r) { r };
              };
              let removedByName = switch (item.removedByUserId) {
                case null { "Admin" };
                case (?adminId) {
                  switch (users.get(adminId)) {
                    case null { adminId.toText() };
                    case (?u) { u.name };
                  };
                };
              };
              text #= p.name # " | Qty: " # formatFloat(item.quantity) # " | Removed by: " # removedByName # " | Reason: " # reasonText # "\n";
            };
          };
        };
        text #= "\n";
      };

      // Shipping and total
      text #= "TOTALS\n";
      text #= "------\n";
      text #= "Shipping share: " # formatFloat(userShippingShare) # "\n";
      text #= "Total due: " # formatFloat(userTotal) # "\n";

      // Upsert: find existing confirmation for (orderId, userId)
      let existing = confirmations.entries()
        .find(func((_, c) : (Nat, OrderTypes.OrderConfirmation)) : Bool {
          c.orderId == orderId and Principal.equal(c.userId, userId)
        });

      switch (existing) {
        case (?(existingId, _)) {
          // Update existing
          confirmations.add(existingId, {
            id = existingId;
            orderId;
            userId;
            confirmationText = text;
            createdAt = now;
          });
        };
        case null {
          // Insert new
          let newId = nextConfirmationId.value;
          nextConfirmationId.value += 1;
          confirmations.add(newId, {
            id = newId;
            orderId;
            userId;
            confirmationText = text;
            createdAt = now;
          });
        };
      };
      count += 1;
    };

    #ok(count);
  };

  public func listMyConfirmations(
    confirmations : Map.Map<Nat, OrderTypes.OrderConfirmation>,
    caller : Principal,
  ) : [OrderTypes.OrderConfirmation] {
    confirmations.values()
      .filter(func(c : OrderTypes.OrderConfirmation) : Bool {
        Principal.equal(c.userId, caller)
      })
      .toArray();
  };

  public func listOrderConfirmations(
    confirmations : Map.Map<Nat, OrderTypes.OrderConfirmation>,
    orderId : Nat,
  ) : [OrderTypes.OrderConfirmation] {
    confirmations.values()
      .filter(func(c : OrderTypes.OrderConfirmation) : Bool { c.orderId == orderId })
      .toArray();
  };

  public func getConfirmation(
    confirmations : Map.Map<Nat, OrderTypes.OrderConfirmation>,
    id : Nat,
    caller : Principal,
    isAdmin : Bool,
  ) : ?OrderTypes.OrderConfirmation {
    switch (confirmations.get(id)) {
      case null { null };
      case (?c) {
        if (isAdmin or Principal.equal(c.userId, caller)) { ?c } else { null };
      };
    };
  };

  public func listParticipantSummary(
    orders : Map.Map<Nat, Order>,
    items : Map.Map<Nat, OrderItem>,
    products : Map.Map<Nat, ProductTypes.Product>,
    users : Map.Map<Principal, Types.User>,
    orderId : Nat,
  ) : [OrderTypes.ParticipantSummary] {
    let order = switch (orders.get(orderId)) {
      case null { return [] };
      case (?o) { o };
    };

    let allItems = items.values()
      .filter(func(item : OrderItem) : Bool { item.orderId == orderId })
      .toArray();

    let activeUserSet = Set.empty<Principal>();
    for (item in allItems.values()) {
      if (item.status == #active) {
        activeUserSet.add(item.userId);
      };
    };
    let activeUserCount = activeUserSet.size();
    let shippingShare : Float = switch (order.shippingCost) {
      case null { 0.0 };
      case (?cost) {
        if (activeUserCount == 0) { 0.0 } else { cost / activeUserCount.toFloat() };
      };
    };

    let allUserSet = Set.empty<Principal>();
    for (item in allItems.values()) {
      allUserSet.add(item.userId);
    };

    allUserSet.values()
      .map(func(userId : Principal) : OrderTypes.ParticipantSummary {
        let userName = switch (users.get(userId)) {
          case null { userId.toText() };
          case (?u) { u.name };
        };
        let activeItems = allItems.filter(func(item : OrderItem) : Bool {
          Principal.equal(item.userId, userId) and item.status == #active
        });
        var runningTotal : Float = 0.0;
        let itemSummaries = List.empty<OrderTypes.ParticipantItemSummary>();
        for (item in activeItems.values()) {
          switch (products.get(item.productId)) {
            case null {};
            case (?p) {
              let effectiveQty = if (p.unit_splittable and p.unit_volume_weight > 0.0) {
                item.quantity / p.unit_volume_weight
              } else {
                item.quantity
              };
              let lineTotal = Float.nearest(effectiveQty * p.price_per_unit_excl_tax * (1.0 + p.tax_rate));
              runningTotal += lineTotal;
              itemSummaries.add({
                productName = p.name;
                quantity = item.quantity;
                lineTotalInclTax = lineTotal;
              });
            };
          };
        };
        let userShippingShare = if (activeItems.size() > 0) { shippingShare } else { 0.0 };
        {
          userId;
          userName;
          items = itemSummaries.toArray();
          shippingShare = userShippingShare;
          totalDue = runningTotal + userShippingShare;
        };
      })
      .toArray();
  };

  public func listRemovedItems(
    items : Map.Map<Nat, OrderItem>,
    products : Map.Map<Nat, ProductTypes.Product>,
    users : Map.Map<Principal, Types.User>,
    orderId : Nat,
  ) : [OrderTypes.RemovedItemAudit] {
    items.values()
      .filter(func(item : OrderItem) : Bool {
        item.orderId == orderId and item.status == #removed_by_admin
      })
      .filterMap(func(item : OrderItem) : ?OrderTypes.RemovedItemAudit {
        let product = switch (products.get(item.productId)) {
          case null { return null };
          case (?p) { p };
        };
        let userName = switch (users.get(item.userId)) {
          case null { item.userId.toText() };
          case (?u) { u.name };
        };
        let removedByUserName = switch (item.removedByUserId) {
          case null { null };
          case (?adminId) {
            switch (users.get(adminId)) {
              case null { ?adminId.toText() };
              case (?u) { ?u.name };
            };
          };
        };
        ?{
          orderItemId = item.id;
          productId = item.productId;
          productName = product.name;
          userId = item.userId;
          userName;
          quantity = item.quantity;
          removedReason = item.removedReason;
          removedAt = item.removedAt;
          removedByUserId = item.removedByUserId;
          removedByUserName;
        };
      })
      .toArray();
  };

  public func getOrderSummaries(
    _orders : Map.Map<Nat, Order>,
    items : Map.Map<Nat, OrderItem>,
    products : Map.Map<Nat, ProductTypes.Product>,
    orderId : Nat,
  ) : [OrderSummary] {
    // Collect active items for this order
    let activeItems = items.values()
      .filter(func(item : OrderItem) : Bool {
        item.orderId == orderId and item.status == #active
      })
      .toArray();

    if (activeItems.size() == 0) {
      return [];
    };

    // Group by productId — collect unique product IDs
    let productIds = Set.empty<Nat>();
    for (item in activeItems.values()) {
      productIds.add(item.productId);
    };

    // Build one summary per product
    productIds.values()
      .filterMap(func(productId : Nat) : ?OrderSummary {
        let product = switch (products.get(productId)) {
          case null { return null };
          case (?p) { p };
        };
        // Sum quantities and count distinct orderers
        // For splittable products, quantity is stored in native measure (kg/L).
        // Convert to effective units: effectiveQty = quantity / unit_volume_weight
        var totalUnits : Float = 0.0;
        let orderers = Set.empty<Principal>();
        for (item in activeItems.values()) {
          if (item.productId == productId) {
            let effectiveQty = if (product.unit_splittable) {
              if (product.unit_volume_weight > 0.0) { item.quantity / product.unit_volume_weight } else { item.quantity };
            } else {
              item.quantity;
            };
            totalUnits += effectiveQty;
            orderers.add(item.userId);
          };
        };
        let unitsPerPackage = product.units_per_package.toFloat();
        let remainder = totalUnits - (Float.floor(totalUnits / unitsPerPackage) * unitsPerPackage);
        let unitsMissing = if (remainder == 0.0) { 0.0 } else { unitsPerPackage - remainder };
        let packagesToOrder : Nat = Int.abs(Float.ceil(totalUnits / unitsPerPackage).toInt());
        let pricePerPackageExcl = product.price_per_unit_excl_tax * unitsPerPackage;
        let pricePerPackageIncl = pricePerPackageExcl * (1.0 + product.tax_rate);
        ?{
          productId;
          orderId;
          totalUnitsOrdered = totalUnits;
          unitsMissingForFullPackage = unitsMissing;
          packagesToOrder;
          lineTotalExclTax = packagesToOrder.toFloat() * pricePerPackageExcl;
          lineTotalInclTax = packagesToOrder.toFloat() * pricePerPackageIncl;
          orderableAsIs = unitsMissing == 0.0;
          activeOrderersCount = orderers.size();
        };
      })
      .toArray();
  };
};
