import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actorFactory } from "../lib/actor";
import type { Order } from "../types";

const ORDERS_KEY = ["orders"] as const;
const openOrdersKey = ["orders", "open"] as const;
const orderKey = (id: bigint) => ["orders", id.toString()] as const;

// ─── List (admin) ─────────────────────────────────────────────────────────────

export function useOrdersList() {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<Order[]>({
    queryKey: ORDERS_KEY,
    queryFn: async () => {
      if (!actor) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listOrders();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30 * 1000,
  });
}

// ─── Open orders (users) ──────────────────────────────────────────────────────

export function useOpenOrdersList() {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<Order[]>({
    queryKey: openOrdersKey,
    queryFn: async () => {
      if (!actor) return [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).listOpenOrders();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30 * 1000,
  });
}

// ─── Single ───────────────────────────────────────────────────────────────────

export function useOrder(id: bigint | undefined) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<Order | null>({
    queryKey: orderKey(id ?? BigInt(0)),
    queryFn: async () => {
      if (!actor || id === undefined) return null;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return (actor as any).getOrder(id);
    },
    enabled: !!actor && !isFetching && id !== undefined,
    staleTime: 30 * 1000,
  });
}

// ─── Create ───────────────────────────────────────────────────────────────────

export function useCreateOrder() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: Record<string, unknown>) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).createOrder(input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as Order;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
      queryClient.invalidateQueries({ queryKey: openOrdersKey });
    },
  });
}

// ─── Update ───────────────────────────────────────────────────────────────────

export function useUpdateOrder() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: { id: bigint; input: Record<string, unknown> }) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).updateOrder(id, input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as Order;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
      queryClient.invalidateQueries({ queryKey: openOrdersKey });
      queryClient.setQueryData(orderKey(updated.id), updated);
    },
  });
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export function useDeleteOrder() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).deleteOrder(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
      queryClient.invalidateQueries({ queryKey: openOrdersKey });
      queryClient.removeQueries({ queryKey: orderKey(id) });
    },
  });
}

// ─── Close ────────────────────────────────────────────────────────────────────

export function useCloseOrder() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).closeOrder(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as Order;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
      queryClient.invalidateQueries({ queryKey: openOrdersKey });
      queryClient.setQueryData(orderKey(updated.id), updated);
    },
  });
}

// ─── Reopen ───────────────────────────────────────────────────────────────────

export function useReopenOrder() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result = await (actor as any).reopenOrder(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok as Order;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
      queryClient.invalidateQueries({ queryKey: openOrdersKey });
      queryClient.setQueryData(orderKey(updated.id), updated);
    },
  });
}

export { ORDERS_KEY, openOrdersKey, orderKey };
