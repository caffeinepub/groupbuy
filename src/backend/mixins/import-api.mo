import Types "../types";
import SupplierTypes "../types/suppliers";
import ProductTypes "../types/products";
import SuppliersLib "../lib/Suppliers";
import ProductsLib "../lib/Products";
import UsersLib "../lib/Users";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import List "mo:core/List";

mixin (
  users : Map.Map<Principal, Types.User>,
  suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
  products : Map.Map<Nat, ProductTypes.Product>,
  nextSupplierId : { var value : Nat },
  nextProductId : { var value : Nat },
) {

  public shared ({ caller }) func importSuppliers(
    inputs : [SupplierTypes.CreateSupplierInput]
  ) : async { #ok : { successCount : Nat; createdIds : [Nat]; errors : [(Nat, Text)] }; #err : Text } {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    var successCount : Nat = 0;
    let errorList = List.empty<(Nat, Text)>();
    let createdIds = List.empty<Nat>();
    var i : Nat = 0;
    for (input in inputs.vals()) {
      if (input.name == "") {
        errorList.add((i, "Supplier name cannot be empty"));
      } else {
        let created = SuppliersLib.create(suppliers, nextSupplierId, input);
        createdIds.add(created.id);
        successCount += 1;
      };
      i += 1;
    };
    #ok({ successCount; createdIds = createdIds.toArray(); errors = errorList.toArray() });
  };

  public shared ({ caller }) func importProducts(
    inputs : [ProductTypes.CreateProductInput]
  ) : async { #ok : { successCount : Nat; errors : [(Nat, Text)] }; #err : Text } {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    var successCount : Nat = 0;
    let errorList = List.empty<(Nat, Text)>();
    var i : Nat = 0;
    for (input in inputs.vals()) {
      switch (ProductsLib.create(products, suppliers, nextProductId, input)) {
        case (#ok(_)) { successCount += 1 };
        case (#err(msg)) { errorList.add((i, msg)) };
      };
      i += 1;
    };
    #ok({ successCount; errors = errorList.toArray() });
  };
};
