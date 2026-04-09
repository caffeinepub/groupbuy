import Types "../types";
import ProductTypes "../types/products";
import SupplierTypes "../types/suppliers";
import ProductsLib "../lib/Products";
import UsersLib "../lib/Users";
import Map "mo:core/Map";
import Principal "mo:core/Principal";

mixin (
  users : Map.Map<Principal, Types.User>,
  suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
  products : Map.Map<Nat, ProductTypes.Product>,
  nextProductId : { var value : Nat },
) {

  public shared ({ caller }) func createProduct(input : ProductTypes.CreateProductInput) : async ProductTypes.ProductResult {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    ProductsLib.create(products, suppliers, nextProductId, input);
  };

  public shared ({ caller }) func updateProduct(id : Nat, input : ProductTypes.UpdateProductInput) : async ProductTypes.ProductResult {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    ProductsLib.update(products, id, input);
  };

  public shared ({ caller }) func deleteProduct(id : Nat) : async { #ok; #err : Text } {
    if (not UsersLib.checkAdmin(users, caller)) {
      return #err("Unauthorized: admin only");
    };
    ProductsLib.delete(products, id);
  };

  public shared query ({ caller }) func getProduct(id : Nat) : async ?ProductTypes.ProductPublic {
    ProductsLib.get(products, id);
  };

  public shared query ({ caller }) func listProducts(supplierId : ?Nat) : async [ProductTypes.ProductPublic] {
    ProductsLib.list(products, supplierId);
  };

  public shared query ({ caller }) func listProductsBySupplier(supplierId : Nat) : async [ProductTypes.ProductPublic] {
    ProductsLib.listBySupplier(products, supplierId);
  };
};
