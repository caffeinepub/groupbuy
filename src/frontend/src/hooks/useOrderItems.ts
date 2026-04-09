import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actorFactory } from "../lib/actor";
import type { OrderItem, OrderSummary } from "../types";
import { orderKey } from "./useOrders";

const myOrderItemsKey = (orderId: bigint) =>
  ["order-items", "mine", orderId.toString()] as const;
const allOrderItemsKey = (orderId: bigint) =>
  ["order-items", "all", orderId.toString()] as const;
const orderSummariesKey = (orderId: bigint) =>
  ["order-summaries", orderId.toString()] as const;

// ─── Invalidate all caches for an order ───────────────────────────────────────

function invalidateOrderCaches(
  queryClient: ReturnType<typeof useQueryClient>,
  orderId: bigint,
) {
  queryClient.invalidateQueries({ queryKey: myOrderItemsKey(orderId) });
  queryClient.invalidateQueries({ queryKey: allOrderItemsKey(orderId) });
  queryClient.invalidateQueries({ queryKey: orderSummariesKey(orderId) });
  queryClient.invalidateQueries({ queryKey: orderKey(orderId) });
}

// ─── My order items (current user) ───────────────────────────────────────────

export function useMyOrderItems(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<OrderItem[]>({
    queryKey:
      orderId !== undefined
        ? myOrderItemsKey(orderId)
        : ["order-items", "mine", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listMyOrderItems(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 15 * 1000,
  });
}

// ─── All order items (admin) ──────────────────────────────────────────────────

export function useAllOrderItems(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<OrderItem[]>({
    queryKey:
      orderId !== undefined
        ? allOrderItemsKey(orderId)
        : ["order-items", "all", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listAllOrderItems(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 15 * 1000,
  });
}

// ─── Order summaries (aggregated per product) ─────────────────────────────────

export function useOrderSummaries(orderId: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<OrderSummary[]>({
    queryKey:
      orderId !== undefined
        ? orderSummariesKey(orderId)
        : ["order-summaries", "none"],
    queryFn: async () => {
      if (!actor || orderId === undefined) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getOrderSummaries(orderId);
    },
    enabled: !!actor && !isFetching && orderId !== undefined,
    staleTime: 15 * 1000,
  });
}

// ─── Add order item ───────────────────────────────────────────────────────────

export function useAddOrderItem() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: {
      orderId: bigint;
      productId: bigint;
      quantity: number;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).addOrderItem(input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as OrderItem;
    },
    onSuccess: (item) => {
      invalidateOrderCaches(queryClient, item.orderId);
    },
  });
}

// ─── Update order item ────────────────────────────────────────────────────────

export function useUpdateOrderItem() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: {
      id: bigint;
      quantity: number;
      orderId: bigint;
    }) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).updateOrderItem(variables.id, {
        quantity: variables.quantity,
      });
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as OrderItem;
    },
    onSuccess: (_item, variables) => {
      invalidateOrderCaches(queryClient, variables.orderId);
    },
  });
}

// ─── Delete order item ────────────────────────────────────────────────────────

export function useDeleteOrderItem() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id }: { id: bigint; orderId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).deleteOrderItem(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return id;
    },
    onSuccess: (_id, variables) => {
      invalidateOrderCaches(queryClient, variables.orderId);
    },
  });
}

// ─── Admin: remove order item with reason ────────────────────────────────────

export function useRemoveOrderItemByAdmin() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      reason,
    }: { id: bigint; reason: string; orderId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).removeOrderItemByAdmin(id, {
        reason,
      });
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as OrderItem;
    },
    onSuccess: (_item, variables) => {
      invalidateOrderCaches(queryClient, variables.orderId);
    },
  });
}

export { myOrderItemsKey, allOrderItemsKey, orderSummariesKey };
