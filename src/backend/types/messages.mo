module {
  public type Message = {
    id : Nat;
    orderId : Nat;
    subject : Text;
    body : Text;
    authorId : Principal;
    createdAt : Int;
  };

  public type MessagePublic = {
    id : Nat;
    orderId : Nat;
    subject : Text;
    body : Text;
    authorId : Principal;
    createdAt : Int;
  };

  public type CreateMessageArgs = {
    orderId : Nat;
    subject : Text;
    body : Text;
  };

  public type MessageResult = { #ok : MessagePublic; #err : Text };
};
