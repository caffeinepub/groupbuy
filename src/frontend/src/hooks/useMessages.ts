import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { actorFactory } from "../lib/actor";
import type { CreateMessageArgs, Message } from "../types";

const orderMessagesKey = (orderId: bigint) =>
  ["messages", "order", orderId.toString()] as const;

// ─── List messages for an order ───────────────────────────────────────────────

export function useOrderMessages(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<Message[]>({
    queryKey:
      orderId !== undefined
        ? orderMessagesKey(orderId)
        : ["messages", "order", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      return actor.listOrderMessages(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 30 * 1000,
  });
}

// ─── Create message ───────────────────────────────────────────────────────────

export function useCreateMessage() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (args: CreateMessageArgs) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.createMessage(args);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as Message;
    },
    onSuccess: (msg) => {
      queryClient.invalidateQueries({
        queryKey: orderMessagesKey(msg.orderId),
      });
      toast.success("Message sent");
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to send message");
    },
  });
}

// ─── Delete message ───────────────────────────────────────────────────────────

export function useDeleteMessage() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, orderId }: { id: bigint; orderId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.deleteMessage(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return orderId;
    },
    onSuccess: (orderId) => {
      queryClient.invalidateQueries({ queryKey: orderMessagesKey(orderId) });
      toast.success("Message deleted");
    },
    onError: (err: Error) => {
      toast.error(err.message ?? "Failed to delete message");
    },
  });
}

export { orderMessagesKey };
