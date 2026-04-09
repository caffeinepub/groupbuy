import Types "../types";
import Map "mo:core/Map";
import Time "mo:core/Time";
import Principal "mo:core/Principal";

module {
  public func toPublic(u : Types.User) : Types.UserPublic {
    { id = u.id; name = u.name; email = u.email; phone = u.phone; role = u.role; createdAt = u.createdAt };
  };

  public func registerOrGet(
    users : Map.Map<Principal, Types.User>,
    caller : Principal,
  ) : Types.RegisterResult {
    switch (users.get(caller)) {
      case (?existing) { #existingUser(toPublic(existing)) };
      case null {
        let role : Types.Role = if (users.isEmpty()) { #admin } else { #user };
        let newUser : Types.User = {
          id = caller;
          var name = "";
          var email = "";
          var phone = "";
          role;
          createdAt = Time.now();
        };
        users.add(caller, newUser);
        #newUser;
      };
    };
  };

  public func getUser(
    users : Map.Map<Principal, Types.User>,
    caller : Principal,
  ) : ?Types.UserPublic {
    switch (users.get(caller)) {
      case (?u) { ?toPublic(u) };
      case null { null };
    };
  };

  public func updateProfile(
    users : Map.Map<Principal, Types.User>,
    caller : Principal,
    name : Text,
    email : Text,
    phone : Text,
  ) : Types.UpdateResult {
    switch (users.get(caller)) {
      case null { #err("User not found. Please register first.") };
      case (?u) {
        u.name := name;
        u.email := email;
        u.phone := phone;
        #ok(toPublic(u));
      };
    };
  };

  public func checkAdmin(
    users : Map.Map<Principal, Types.User>,
    caller : Principal,
  ) : Bool {
    switch (users.get(caller)) {
      case (?u) { u.role == #admin };
      case null { false };
    };
  };
};
