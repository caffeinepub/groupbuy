module {
  public type Role = { #admin; #user };

  public type User = {
    id : Principal;
    var name : Text;
    var email : Text;
    var phone : Text;
    role : Role;
    createdAt : Int;
  };

  // Shared (immutable) version for API boundary
  public type UserPublic = {
    id : Principal;
    name : Text;
    email : Text;
    phone : Text;
    role : Role;
    createdAt : Int;
  };

  public type RegisterResult = { #newUser; #existingUser : UserPublic };
  public type UpdateResult = { #ok : UserPublic; #err : Text };
};
