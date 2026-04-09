import MessageTypes "../types/messages";
import Map "mo:core/Map";
import Int "mo:core/Int";
import Principal "mo:core/Principal";

module {
  public type Message = MessageTypes.Message;
  public type MessagePublic = MessageTypes.MessagePublic;

  func toPublic(m : Message) : MessagePublic {
    {
      id = m.id;
      orderId = m.orderId;
      subject = m.subject;
      body = m.body;
      authorId = m.authorId;
      createdAt = m.createdAt;
    };
  };

  public func create(
    messages : Map.Map<Nat, Message>,
    nextId : { var value : Nat },
    caller : Principal,
    args : MessageTypes.CreateMessageArgs,
    now : Int,
  ) : MessageTypes.MessageResult {
    let id = nextId.value;
    nextId.value += 1;
    let msg : Message = {
      id;
      orderId = args.orderId;
      subject = args.subject;
      body = args.body;
      authorId = caller;
      createdAt = now;
    };
    messages.add(id, msg);
    #ok(toPublic(msg));
  };

  public func list(messages : Map.Map<Nat, Message>) : [MessagePublic] {
    messages.values()
      .map(func(m : Message) : MessagePublic { toPublic(m) })
      .toArray();
  };

  public func listByOrder(
    messages : Map.Map<Nat, Message>,
    orderId : Nat,
  ) : [MessagePublic] {
    let filtered = messages.values()
      .filter(func(m : Message) : Bool { m.orderId == orderId })
      .toArray();
    // Sort ascending by createdAt
    let sorted = filtered.sort(func(a : Message, b : Message) : { #less; #equal; #greater } {
      Int.compare(a.createdAt, b.createdAt)
    });
    sorted.map(func(m : Message) : MessagePublic { toPublic(m) });
  };

  public func delete(
    messages : Map.Map<Nat, Message>,
    id : Nat,
  ) : { #ok; #err : Text } {
    switch (messages.get(id)) {
      case null { #err("Message not found") };
      case (?_) {
        messages.remove(id);
        #ok;
      };
    };
  };
};
