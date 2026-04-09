import Types "../types";
import MessageTypes "../types/messages";
import Messages "../lib/Messages";
import Users "../lib/Users";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Time "mo:core/Time";

mixin (
  users : Map.Map<Principal, Types.User>,
  messages : Map.Map<Nat, MessageTypes.Message>,
  nextMessageId : { var value : Nat },
) {

  public shared ({ caller }) func createMessage(args : MessageTypes.CreateMessageArgs) : async MessageTypes.MessageResult {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Messages.create(messages, nextMessageId, caller, args, Time.now());
  };

  public query func listOrderMessages(orderId : Nat) : async [MessageTypes.MessagePublic] {
    Messages.listByOrder(messages, orderId);
  };

  public shared ({ caller }) func deleteMessage(id : Nat) : async { #ok; #err : Text } {
    if (not Users.checkAdmin(users, caller)) {
      return #err("Admin access required");
    };
    Messages.delete(messages, id);
  };

};
