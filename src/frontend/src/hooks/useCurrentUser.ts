import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { UserPublic } from "../backend";
import { actorFactory } from "../lib/actor";
import { useAuth } from "./useAuth";

export interface UseCurrentUserReturn {
  user: UserPublic | null | undefined;
  isLoading: boolean;
  isNewUser: boolean;
  refetch: () => void;
  updateProfile: (
    name: string,
    email: string,
    phone: string,
  ) => Promise<{ success: boolean; error?: string }>;
}

export function useCurrentUser(): UseCurrentUserReturn {
  const { isAuthenticated } = useAuth();
  const { actor, isFetching } = useActor(actorFactory);
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["currentUser"],
    queryFn: async () => {
      if (!actor) return null;
      const result = await actor.registerOrGetUser();
      if (result.__kind__ === "newUser") {
        return null;
      }
      return result.existingUser;
    },
    enabled: isAuthenticated && !!actor && !isFetching,
    staleTime: 1000 * 60 * 5,
  });

  const isNewUser = isAuthenticated && data === null && !isLoading;

  const { mutateAsync: updateProfileMutation } = useMutation({
    mutationFn: async ({
      name,
      email,
      phone,
    }: { name: string; email: string; phone: string }) => {
      if (!actor) throw new Error("Actor not ready");
      return actor.updateProfile(name, email, phone);
    },
    onSuccess: (result) => {
      if (result.__kind__ === "ok") {
        queryClient.setQueryData(["currentUser"], result.ok);
      }
    },
  });

  async function updateProfile(name: string, email: string, phone: string) {
    try {
      const result = await updateProfileMutation({ name, email, phone });
      if (result.__kind__ === "ok") {
        return { success: true };
      }
      return { success: false, error: result.err };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  }

  return {
    user: data,
    isLoading: isLoading || (isAuthenticated && isFetching),
    isNewUser,
    refetch,
    updateProfile,
  };
}
