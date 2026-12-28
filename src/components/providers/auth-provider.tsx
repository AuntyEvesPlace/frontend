"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, ApiRequestError, refreshLogin } from "@/lib/api";
import { finishSignOut, getAccessToken, signOut } from "@/lib/auth";
import type { Teacher } from "@/lib/types";

interface AuthContextValue {
  user: Teacher | null;
  loading: boolean;
  /** The server could not be reached, so we do not know if they are signed in. */
  unreachable: boolean;
  isAdmin: boolean;
  refreshUser: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreachable, setUnreachable] = useState(false);

  const refreshUser = useCallback(async (): Promise<boolean> => {
    try {
      if (!getAccessToken()) {
        // The browser may have cleared the token but kept the session cookie.
        const result = (await finishSignOut()) ? "denied" : await refreshLogin();
        if (result !== "ok") {
          setUser(null);
          setUnreachable(result === "unreachable");
          return false;
        }
      }
      const me = await api<Teacher>("/api/v1/auth/me");
      setUser(me);
      setUnreachable(false);
      return true;
    } catch (e) {
      setUser(null);
      // api() has already cleared the login if the server refused it.
      setUnreachable(!(e instanceof ApiRequestError && e.status === 401));
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    await signOut();
    setUser(null);
    window.location.href = "/login";
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      unreachable,
      isAdmin: user?.role === "admin",
      refreshUser,
      logout,
    }),
    [user, loading, unreachable, refreshUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
