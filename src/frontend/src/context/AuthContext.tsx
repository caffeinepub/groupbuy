import { type ReactNode, createContext, useContext } from "react";
import type { UserPublic } from "../backend";
import { Role } from "../backend";
import { useAuth } from "../hooks/useAuth";
import { useCurrentUser } from "../hooks/useCurrentUser";

interface AuthContextValue {
  user: UserPublic | null | undefined;
  role: Role | null;
  isAdmin: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  isNewUser: boolean;
  login: () => void;
  logout: () => void;
  updateProfile: (
    name: string,
    email: string,
    phone: string,
  ) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isInitializing, login, logout } = useAuth();
  const { user, isLoading, isNewUser, updateProfile } = useCurrentUser();

  const role = user?.role ?? null;
  const isAdmin = role === Role.admin;

  const value: AuthContextValue = {
    user,
    role,
    isAdmin,
    isLoading: isInitializing || isLoading,
    isAuthenticated,
    isNewUser,
    login,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used within AuthProvider");
  return ctx;
}
