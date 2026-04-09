import Types "../types";
import SupplierTypes "../types/suppliers";
import SuppliersLib "../lib/Suppliers";
import UsersLib "../lib/Users";
import Map "mo:core/Map";
import Principal "mo:core/Principal";

mixin (
  users : Map.Map<Principal, Types.User>,
  suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
  nextSupplierId : { var value : Nat },
) {

  public shared ({ caller }) func createSupplier(input : SupplierTypes.CreateSupplierInput) : async SupplierTypes.SupplierResult {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    #ok(SuppliersLib.create(suppliers, nextSupplierId, input));
  };

  public shared ({ caller }) func updateSupplier(id : Nat, input : SupplierTypes.UpdateSupplierInput) : async SupplierTypes.SupplierResult {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    SuppliersLib.update(suppliers, id, input);
  };

  public shared ({ caller }) func deleteSupplier(id : Nat) : async { #ok; #err : Text } {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    SuppliersLib.delete(suppliers, id);
  };

  public shared query ({ caller }) func getSupplier(id : Nat) : async ?SupplierTypes.SupplierPublic {
    SuppliersLib.get(suppliers, id);
  };

  public shared query ({ caller }) func listSuppliers() : async [SupplierTypes.SupplierPublic] {
    SuppliersLib.list(suppliers);
  };
};
