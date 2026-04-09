module {
  public type Order = {
    id : Nat;
    supplierId : Nat;
    var description : Text;
    var closed : Bool;
    var shippingCost : ?Float;
    var closingDate : Text;
    var paymentInfo : ?Text;
    var pickupInfo : ?Text;
    var moreInfoUrl : ?Text;
    var coordinatorId : ?Principal;
    createdAt : Int;
  };

  public type OrderPublic = {
    id : Nat;
    supplierId : Nat;
    description : Text;
    closed : Bool;
    shippingCost : ?Float;
    closingDate : Text;
    paymentInfo : ?Text;
    pickupInfo : ?Text;
    moreInfoUrl : ?Text;
    coordinatorId : ?Principal;
    createdAt : Int;
  };

  public type OrderItemStatus = { #active; #removed_by_admin };

  public type OrderItem = {
    id : Nat;
    orderId : Nat;
    productId : Nat;
    userId : Principal;
    var quantity : Float;
    createdAt : Int;
    var modifiedAt : Int;
    var status : OrderItemStatus;
    var removedReason : ?Text;
    var removedAt : ?Int;
    var removedByUserId : ?Principal;
  };

  public type OrderItemPublic = {
    id : Nat;
    orderId : Nat;
    productId : Nat;
    userId : Principal;
    quantity : Float;
    createdAt : Int;
    modifiedAt : Int;
    status : OrderItemStatus;
    removedReason : ?Text;
    removedAt : ?Int;
    removedByUserId : ?Principal;
  };

  public type OrderSummary = {
    productId : Nat;
    orderId : Nat;
    totalUnitsOrdered : Float;
    unitsMissingForFullPackage : Float;
    packagesToOrder : Nat;
    lineTotalExclTax : Float;
    lineTotalInclTax : Float;
    orderableAsIs : Bool;
    activeOrderersCount : Nat;
  };

  public type CreateOrderInput = {
    supplierId : Nat;
    description : Text;
    closingDate : Text;
    shippingCost : ?Float;
    paymentInfo : ?Text;
    pickupInfo : ?Text;
    moreInfoUrl : ?Text;
    coordinatorId : ?Principal;
  };

  public type UpdateOrderInput = {
    description : ?Text;
    closingDate : ?Text;
    shippingCost : ?Float;
    paymentInfo : ?Text;
    pickupInfo : ?Text;
    moreInfoUrl : ?Text;
    coordinatorId : ?Principal;
    closed : ?Bool;
  };

  public type CreateOrderItemInput = {
    orderId : Nat;
    productId : Nat;
    quantity : Float;
  };

  public type UpdateOrderItemInput = {
    quantity : Float;
  };

  public type RemoveOrderItemInput = {
    reason : ?Text;
  };

  public type OrderConfirmation = {
    id : Nat;
    orderId : Nat;
    userId : Principal;
    confirmationText : Text;
    createdAt : Int;
  };

  public type ParticipantItemSummary = {
    productName : Text;
    quantity : Float;
    lineTotalInclTax : Float;
  };

  public type ParticipantSummary = {
    userId : Principal;
    userName : Text;
    items : [ParticipantItemSummary];
    shippingShare : Float;
    totalDue : Float;
  };

  public type RemovedItemAudit = {
    orderItemId : Nat;
    productId : Nat;
    productName : Text;
    userId : Principal;
    userName : Text;
    quantity : Float;
    removedReason : ?Text;
    removedAt : ?Int;
    removedByUserId : ?Principal;
    removedByUserName : ?Text;
  };

  public type OrderResult = { #ok : OrderPublic; #err : Text };
  public type OrderItemResult = { #ok : OrderItemPublic; #err : Text };
  public type ConfirmationResult = { #ok : Nat; #err : Text };
};
