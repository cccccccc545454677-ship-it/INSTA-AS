import React, {
  createContext,
  useContext,
  useCallback,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSession } from "../endpoints/auth/session_GET.schema";
import { postLogout } from "../endpoints/auth/logout_POST.schema";
import {
  callAccountAuth,
  clearStoredAccountToken,
  getStoredAccountToken,
} from "./supabaseAccountAuth";
import { User } from "./User";

export const AUTH_QUERY_KEY = ["auth", "session"] as const;

type AuthState =
  | { type: "loading" }
  | { type: "authenticated"; user: User }
  | { type: "unauthenticated"; errorMessage?: string };

type AuthContextType = {
  authState: AuthState;
  onLogin: (user: User) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const queryClient = useQueryClient();

  const { data, error, status } = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: async () => {
      const result = await getSession();
      if ("error" in result) throw new Error(result.error);
      return result.user;
    },
    retry: 1,
    enabled: true,
    staleTime: Infinity,
  });

  const authState: AuthState =
    status === "pending"
      ? { type: "loading" }
      : status === "error"
        ? {
            type: "unauthenticated",
            errorMessage:
              error instanceof Error ? error.message : "Session check failed",
          }
        : data
          ? { type: "authenticated", user: data }
          : { type: "unauthenticated" };

  const logout = useCallback(async () => {
    queryClient.setQueryData(AUTH_QUERY_KEY, null);

    const token = getStoredAccountToken();
    if (token) {
      try {
        await callAccountAuth({ action: "logout" }, token);
      } catch (error) {
        console.warn("Supabase logout did not complete:", error);
      } finally {
        clearStoredAccountToken();
      }
    }

    // Also close any existing Google/Floot cookie session.
    try {
      await postLogout();
    } catch (error) {
      console.warn("Legacy OAuth logout did not complete:", error);
    }

    queryClient.resetQueries();
  }, [queryClient]);

  const onLogin = useCallback(
    (user: User) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, user);
    },
    [queryClient]
  );

  return (
    <AuthContext.Provider value={{ authState, logout, onLogin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within a AuthProvider");
  }
  return context;
};
