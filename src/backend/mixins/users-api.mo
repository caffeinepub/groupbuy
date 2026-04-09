import Types "../types";
import UsersLib "../lib/Users";
import Map "mo:core/Map";
import Principal "mo:core/Principal";

mixin (users : Map.Map<Principal, Types.User>) {

  public shared ({ caller }) func registerOrGetUser() : async Types.RegisterResult {
    if (caller.isAnonymous()) {
      Runtime.trap("Anonymous principal not allowed");
    };
    UsersLib.registerOrGet(users, caller);
  };

  public shared query ({ caller }) func getMe() : async ?Types.UserPublic {
    if (caller.isAnonymous()) {
      return null;
    };
    UsersLib.getUser(users, caller);
  };

  public shared ({ caller }) func updateProfile(name : Text, email : Text, phone : Text) : async Types.UpdateResult {
    if (caller.isAnonymous()) {
      return #err("Anonymous principal not allowed");
    };
    UsersLib.updateProfile(users, caller, name, email, phone);
  };

  public shared query ({ caller }) func isAdmin() : async Bool {
    if (caller.isAnonymous()) {
      return false;
    };
    UsersLib.checkAdmin(users, caller);
  };
};
