import SupplierTypes "../types/suppliers";
import Map "mo:core/Map";
import Time "mo:core/Time";

module {
  public func toPublic(s : SupplierTypes.Supplier) : SupplierTypes.SupplierPublic {
    {
      id = s.id;
      name = s.name;
      website = s.website;
      order_terms = s.order_terms;
      description = s.description;
      createdAt = s.createdAt;
    };
  };

  public func create(
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
    nextId : { var value : Nat },
    input : SupplierTypes.CreateSupplierInput,
  ) : SupplierTypes.SupplierPublic {
    if (input.name == "") {
      Runtime.trap("Supplier name cannot be empty");
    };
    let id = nextId.value;
    nextId.value += 1;
    let supplier : SupplierTypes.Supplier = {
      id;
      var name = input.name;
      var website = input.website;
      var order_terms = input.order_terms;
      var description = input.description;
      createdAt = Time.now();
    };
    suppliers.add(id, supplier);
    toPublic(supplier);
  };

  public func update(
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
    id : Nat,
    input : SupplierTypes.UpdateSupplierInput,
  ) : SupplierTypes.SupplierResult {
    if (input.name == "") {
      return #err("Supplier name cannot be empty");
    };
    switch (suppliers.get(id)) {
      case null { #err("Supplier not found") };
      case (?s) {
        s.name := input.name;
        s.website := input.website;
        s.order_terms := input.order_terms;
        s.description := input.description;
        #ok(toPublic(s));
      };
    };
  };

  public func delete(
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
    id : Nat,
  ) : { #ok; #err : Text } {
    switch (suppliers.get(id)) {
      case null { #err("Supplier not found") };
      case (?_) {
        suppliers.remove(id);
        #ok;
      };
    };
  };

  public func get(
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
    id : Nat,
  ) : ?SupplierTypes.SupplierPublic {
    switch (suppliers.get(id)) {
      case null { null };
      case (?s) { ?toPublic(s) };
    };
  };

  public func list(
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
  ) : [SupplierTypes.SupplierPublic] {
    suppliers.values().map<SupplierTypes.Supplier, SupplierTypes.SupplierPublic>(
      func(s) { toPublic(s) }
    ).toArray();
  };
};
