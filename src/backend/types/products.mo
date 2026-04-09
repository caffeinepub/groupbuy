module {
  public type UnitMeasure = { #pcs; #kg; #g; #l; #ml; #cl };

  public type Product = {
    id : Nat;
    supplier_id : Nat;
    var article_number : Text;
    var name : Text;
    var brand : ?Text;
    var product_group : Text;
    var units_per_package : Nat;
    var unit_splittable : Bool;
    var unit_volume_weight : Float;
    var unit_measure : UnitMeasure;
    var price_per_unit_excl_tax : Float;
    var tax_rate : Float;
    var product_url : ?Text;
    var image_url : ?Text;
    var unavailable : Bool;
    createdAt : Int;
  };

  public type ProductPublic = {
    id : Nat;
    supplier_id : Nat;
    article_number : Text;
    name : Text;
    brand : ?Text;
    product_group : Text;
    units_per_package : Nat;
    unit_splittable : Bool;
    unit_volume_weight : Float;
    unit_measure : UnitMeasure;
    price_per_unit_excl_tax : Float;
    tax_rate : Float;
    product_url : ?Text;
    image_url : ?Text;
    unavailable : Bool;
    createdAt : Int;
    // Computed fields
    price_per_package_excl_tax : Float;
    price_per_unit_incl_tax : Float;
    price_per_package_incl_tax : Float;
    comparison_price_incl_tax : Float;
  };

  public type CreateProductInput = {
    supplier_id : Nat;
    article_number : Text;
    name : Text;
    brand : ?Text;
    product_group : Text;
    units_per_package : Nat;
    unit_splittable : Bool;
    unit_volume_weight : Float;
    unit_measure : UnitMeasure;
    price_per_unit_excl_tax : Float;
    tax_rate : Float;
    product_url : ?Text;
    image_url : ?Text;
    unavailable : Bool;
  };

  public type UpdateProductInput = {
    article_number : Text;
    name : Text;
    brand : ?Text;
    product_group : Text;
    units_per_package : Nat;
    unit_splittable : Bool;
    unit_volume_weight : Float;
    unit_measure : UnitMeasure;
    price_per_unit_excl_tax : Float;
    tax_rate : Float;
    product_url : ?Text;
    image_url : ?Text;
    unavailable : Bool;
  };

  public type ProductResult = { #ok : ProductPublic; #err : Text };
};
