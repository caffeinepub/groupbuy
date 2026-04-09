module {
  public type Supplier = {
    id : Nat;
    var name : Text;
    var website : ?Text;
    var order_terms : ?Text;
    var description : ?Text;
    createdAt : Int;
  };

  public type SupplierPublic = {
    id : Nat;
    name : Text;
    website : ?Text;
    order_terms : ?Text;
    description : ?Text;
    createdAt : Int;
  };

  public type CreateSupplierInput = {
    name : Text;
    website : ?Text;
    order_terms : ?Text;
    description : ?Text;
  };

  public type UpdateSupplierInput = {
    name : Text;
    website : ?Text;
    order_terms : ?Text;
    description : ?Text;
  };

  public type SupplierResult = { #ok : SupplierPublic; #err : Text };
};
