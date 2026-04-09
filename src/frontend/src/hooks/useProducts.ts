import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateProductInput,
  ProductPublic,
  UpdateProductInput,
} from "../backend";
import { actorFactory } from "../lib/actor";

const PRODUCTS_KEY = ["products"] as const;
const productsBySupplierKey = (supplierId: bigint) =>
  ["products", "supplier", supplierId.toString()] as const;
const productKey = (id: bigint) => ["products", id.toString()] as const;

// ─── List ─────────────────────────────────────────────────────────────────────

export function useProductsList(supplierId?: bigint) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<ProductPublic[]>({
    queryKey:
      supplierId !== undefined
        ? productsBySupplierKey(supplierId)
        : PRODUCTS_KEY,
    queryFn: async () => {
      if (!actor) return [];
      return actor.listProducts(supplierId ?? null);
    },
    enabled: !!actor && !isFetching,
    staleTime: 1000 * 60 * 2,
  });
}

// ─── Single ───────────────────────────────────────────────────────────────────

export function useProduct(id: bigint | null) {
  const { actor, isFetching } = useActor(actorFactory);

  return useQuery<ProductPublic | null>({
    queryKey: productKey(id ?? BigInt(0)),
    queryFn: async () => {
      if (!actor || id === null) return null;
      return actor.getProduct(id);
    },
    enabled: !!actor && !isFetching && id !== null,
    staleTime: 1000 * 60 * 2,
  });
}

// ─── Create ───────────────────────────────────────────────────────────────────

export function useCreateProduct() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateProductInput) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.createProduct(input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      queryClient.invalidateQueries({
        queryKey: productsBySupplierKey(created.supplier_id),
      });
    },
  });
}

// ─── Update ───────────────────────────────────────────────────────────────────

export function useUpdateProduct() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: { id: bigint; input: UpdateProductInput }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.updateProduct(id, input);
      if (result.__kind__ === "err") throw new Error(result.err);
      return result.ok;
    },
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      queryClient.invalidateQueries({
        queryKey: productsBySupplierKey(updated.supplier_id),
      });
      queryClient.setQueryData(productKey(updated.id), updated);
    },
  });
}

// ─── Delete ───────────────────────────────────────────────────────────────────

export function useDeleteProduct() {
  const { actor } = useActor(actorFactory);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      supplierId,
    }: { id: bigint; supplierId: bigint }) => {
      if (!actor) throw new Error("Actor not ready");
      const result = await actor.deleteProduct(id);
      if (result.__kind__ === "err") throw new Error(result.err);
      return { id, supplierId };
    },
    onSuccess: ({ id, supplierId }) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      queryClient.invalidateQueries({
        queryKey: productsBySupplierKey(supplierId),
      });
      queryClient.removeQueries({ queryKey: productKey(id) });
    },
  });
}
