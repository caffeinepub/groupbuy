import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateSupplierInput,
  SupplierPublic,
  UpdateSupplierInput,
} from "../backend";
import { actorFactory } from "../lib/actor";

const SUPPLIERS_KEY = ["suppliers"] as const;
const supplierKey = (id: bigint) => ["suppliers", id.toString()] as const;

// ─── List ─────────────────────────────────────────────────────────────────────

export function useSuppliersList() {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<SupplierPublic[]>({
    queryKey: SUPPLIERS_KEY,
    queryFn: async () => {
      if (!actor) return [];
      return actor.listSuppliers();
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 2,
  });
}

// ─── Single ───────────────────────────────────────────────────────────────────

export function useSupplier(id: bigint | null) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<SupplierPublic | null>({
    queryKey: supplierKey(id ?? BigInt(0)),
    queryFn: async () => {
      if (!actor || id === null) return null;
      return actor.getSupplier(id);
    },
    enabled: !!actor && !isFetching && id !== null,
    staleTime: 1000 * 60 * 2,
  });
}

// ─── Create ───────────────────────────────────────────────────────────────────

export function useCreateSupplier() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateSupplierInput) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.createSupplier(input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SUPPLIERS_KEY });
    },
  });
}

// ─── Update ───────────────────────────────────────────────────────────────────

export function useUpdateSupplier() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: { id: bigint; input: UpdateSupplierInput }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.updateSupplier(id, input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: SUPPLIERS_KEY });
      queryClient.setQueryData(supplierKey(updated.id), updated);
    },
  });
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export function useDeleteSupplier() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.deleteSupplier(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: SUPPLIERS_KEY });
      queryClient.removeQueries({ queryKey: supplierKey(id) });
    },
  });
}
