import ProductTypes "../types/products";
import SupplierTypes "../types/suppliers";
import Map "mo:core/Map";
import Time "mo:core/Time";

module {
  public func toPublic(p : ProductTypes.Product) : ProductTypes.ProductPublic {
    let price_per_package_excl_tax = p.price_per_unit_excl_tax * p.units_per_package.toFloat();
    let price_per_unit_incl_tax = p.price_per_unit_excl_tax * (1.0 + p.tax_rate);
    let price_per_package_incl_tax = price_per_package_excl_tax * (1.0 + p.tax_rate);
    let comparison_price_incl_tax = if (p.unit_volume_weight == 0.0) {
      0.0;
    } else {
      price_per_unit_incl_tax / p.unit_volume_weight;
    };
    {
      id = p.id;
      supplier_id = p.supplier_id;
      article_number = p.article_number;
      name = p.name;
      brand = p.brand;
      product_group = p.product_group;
      units_per_package = p.units_per_package;
      unit_splittable = p.unit_splittable;
      unit_volume_weight = p.unit_volume_weight;
      unit_measure = p.unit_measure;
      price_per_unit_excl_tax = p.price_per_unit_excl_tax;
      tax_rate = p.tax_rate;
      product_url = p.product_url;
      image_url = p.image_url;
      unavailable = p.unavailable;
      createdAt = p.createdAt;
      price_per_package_excl_tax;
      price_per_unit_incl_tax;
      price_per_package_incl_tax;
      comparison_price_incl_tax;
    };
  };

  func validateSplittable(units_per_package : Nat, unit_splittable : Bool) : ?Text {
    if (unit_splittable and units_per_package != 1) {
      ?("unit_splittable may only be true when units_per_package = 1");
    } else {
      null;
    };
  };

  public func create(
    products : Map.Map<Nat, ProductTypes.Product>,
    suppliers : Map.Map<Nat, SupplierTypes.Supplier>,
    nextId : { var value : Nat },
    input : ProductTypes.CreateProductInput,
  ) : ProductTypes.ProductResult {
    if (input.name == "") {
      return #err("Product name cannot be empty");
    };
    if (input.article_number == "") {
      return #err("Article number cannot be empty");
    };
    switch (suppliers.get(input.supplier_id)) {
      case null { return #err("Supplier not found") };
      case (?_) {};
    };
    switch (validateSplittable(input.units_per_package, input.unit_splittable)) {
      case (?msg) { return #err(msg) };
      case null {};
    };
    if (input.units_per_package == 0) {
      return #err("units_per_package must be at least 1");
    };
    let id = nextId.value;
    nextId.value += 1;
    let product : ProductTypes.Product = {
      id;
      supplier_id = input.supplier_id;
      var article_number = input.article_number;
      var name = input.name;
      var brand = input.brand;
      var product_group = input.product_group;
      var units_per_package = input.units_per_package;
      var unit_splittable = input.unit_splittable;
      var unit_volume_weight = input.unit_volume_weight;
      var unit_measure = input.unit_measure;
      var price_per_unit_excl_tax = input.price_per_unit_excl_tax;
      var tax_rate = input.tax_rate;
      var product_url = input.product_url;
      var image_url = input.image_url;
      var unavailable = input.unavailable;
      createdAt = Time.now();
    };
    products.add(id, product);
    #ok(toPublic(product));
  };

  public func update(
    products : Map.Map<Nat, ProductTypes.Product>,
    id : Nat,
    input : ProductTypes.UpdateProductInput,
  ) : ProductTypes.ProductResult {
    if (input.name == "") {
      return #err("Product name cannot be empty");
    };
    if (input.article_number == "") {
      return #err("Article number cannot be empty");
    };
    switch (validateSplittable(input.units_per_package, input.unit_splittable)) {
      case (?msg) { return #err(msg) };
      case null {};
    };
    if (input.units_per_package == 0) {
      return #err("units_per_package must be at least 1");
    };
    switch (products.get(id)) {
      case null { #err("Product not found") };
      case (?p) {
        p.article_number := input.article_number;
        p.name := input.name;
        p.brand := input.brand;
        p.product_group := input.product_group;
        p.units_per_package := input.units_per_package;
        p.unit_splittable := input.unit_splittable;
        p.unit_volume_weight := input.unit_volume_weight;
        p.unit_measure := input.unit_measure;
        p.price_per_unit_excl_tax := input.price_per_unit_excl_tax;
        p.tax_rate := input.tax_rate;
        p.product_url := input.product_url;
        p.image_url := input.image_url;
        p.unavailable := input.unavailable;
        #ok(toPublic(p));
      };
    };
  };

  public func delete(
    products : Map.Map<Nat, ProductTypes.Product>,
    id : Nat,
  ) : { #ok; #err : Text } {
    switch (products.get(id)) {
      case null { #err("Product not found") };
      case (?_) {
        products.remove(id);
        #ok;
      };
    };
  };

  public func get(
    products : Map.Map<Nat, ProductTypes.Product>,
    id : Nat,
  ) : ?ProductTypes.ProductPublic {
    switch (products.get(id)) {
      case null { null };
      case (?p) { ?toPublic(p) };
    };
  };

  public func list(
    products : Map.Map<Nat, ProductTypes.Product>,
    supplierId : ?Nat,
  ) : [ProductTypes.ProductPublic] {
    let iter = switch (supplierId) {
      case null {
        products.values().map(
          func(p : ProductTypes.Product) : ProductTypes.ProductPublic { toPublic(p) }
        );
      };
      case (?sid) {
        products.values()
          .filter(func(p) { p.supplier_id == sid })
          .map(
            func(p : ProductTypes.Product) : ProductTypes.ProductPublic { toPublic(p) }
          );
      };
    };
    iter.toArray();
  };

  public func listBySupplier(
    products : Map.Map<Nat, ProductTypes.Product>,
    supplierId : Nat,
  ) : [ProductTypes.ProductPublic] {
    list(products, ?supplierId);
  };
};
