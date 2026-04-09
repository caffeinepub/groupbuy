import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actorFactory } from "../lib/actor";
import type {
  OrderConfirmation,
  ParticipantSummary,
  RemovedItemAudit,
} from "../types";
import { orderSummariesKey } from "./useOrderItems";

const participantSummaryKey = (orderId: bigint) =>
  ["participant-summary", orderId.toString()] as const;

const removedItemsKey = (orderId: bigint) =>
  ["removed-items", orderId.toString()] as const;

const orderConfirmationsKey = (orderId: bigint) =>
  ["order-confirmations", orderId.toString()] as const;

// ─── Participant summary ──────────────────────────────────────────────────────

export function useParticipantSummary(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<ParticipantSummary[]>({
    queryKey:
      orderId !== undefined
        ? participantSummaryKey(orderId)
        : ["participant-summary", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listParticipantSummary(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 15 * 1000,
  });
}

// ─── Removed items audit ──────────────────────────────────────────────────────

export function useRemovedItems(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<RemovedItemAudit[]>({
    queryKey:
      orderId !== undefined
        ? removedItemsKey(orderId)
        : ["removed-items", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listRemovedItems(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 15 * 1000,
  });
}

// ─── Order confirmations (admin) ──────────────────────────────────────────────

export function useOrderConfirmations(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<OrderConfirmation[]>({
    queryKey:
      orderId !== undefined
        ? orderConfirmationsKey(orderId)
        : ["order-confirmations", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listOrderConfirmations(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 15 * 1000,
  });
}

// ─── Generate confirmations ───────────────────────────────────────────────────

export function useGenerateConfirmations() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).generateOrderConfirmations(orderId);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as bigint;
    },
    onSuccess: (_count, orderId) => {
      queryClient.invalidateQueries({
        queryKey: orderConfirmationsKey(orderId),
      });
      queryClient.invalidateQueries({
        queryKey: participantSummaryKey(orderId),
      });
      queryClient.invalidateQueries({ queryKey: orderSummariesKey(orderId) });
    },
  });
}

export { participantSummaryKey, removedItemsKey, orderConfirmationsKey };
