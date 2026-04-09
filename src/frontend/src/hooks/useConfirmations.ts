import { useActor } from "@caffeineai/core-infrastructure";
import { useQuery } from "@tanstack/react-query";
import type { OrderConfirmation, ParticipantSummary } from "../backend";
import { actorFactory } from "../lib/actor";

const myConfirmationsKey = ["confirmations", "mine"] as const;
const confirmationKey = (id: bigint) =>
  ["confirmations", id.toString()] as const;
const orderConfirmationsKey = (orderId: bigint) =>
  ["confirmations", "order", orderId.toString()] as const;
const participantSummaryKey = (orderId: bigint) =>
  ["participant-summary", orderId.toString()] as const;

// ─── My confirmations (current user) ─────────────────────────────────────────

export function useMyConfirmations() {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<OrderConfirmation[]>({
    queryKey: myConfirmationsKey,
    queryFn: async () => {
      if (!actor) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listMyConfirmations();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30 * 1000,
  });
}

// ─── Single confirmation ──────────────────────────────────────────────────────

export function useConfirmation(id: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<OrderConfirmation | null>({
    queryKey:
      id !== undefined ? confirmationKey(id) : ["confirmations", "none"],
    queryFn: async () => {
      if (!actor || id === undefined) return null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getConfirmation(id);
    },
    enabled: !!actor && !isFetching && id !== undefined,
    staleTime: 30 * 1000,
  });
}

// ─── Order confirmations (admin: all confirmations for an order) ──────────────

export function useOrderConfirmations(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<OrderConfirmation[]>({
    queryKey:
      orderId !== undefined
        ? orderConfirmationsKey(orderId)
        : ["confirmations", "order", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listOrderConfirmations(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 30 * 1000,
  });
}

// ─── Participant summary (admin) ──────────────────────────────────────────────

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
    staleTime: 30 * 1000,
  });
}

export {
  myConfirmationsKey,
  confirmationKey,
  orderConfirmationsKey,
  participantSummaryKey,
};
