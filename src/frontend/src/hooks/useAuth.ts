import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import type { Identity } from "@icp-sdk/core/agent";
import type { Principal } from "@icp-sdk/core/principal";

export interface UseAuthReturn {
  identity: Identity | undefined;
  principal: Principal | undefined;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: () => void;
  logout: () => void;
}

export function useAuth(): UseAuthReturn {
  const { identity, login, clear, isInitializing } = useInternetIdentity();

  const isAuthenticated = !!identity && !identity.getPrincipal().isAnonymous();
  const principal = isAuthenticated ? identity?.getPrincipal() : undefined;

  return {
    identity,
    principal,
    isAuthenticated,
    isInitializing,
    login,
    logout: clear,
  };
}
