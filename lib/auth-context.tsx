"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { authApi, saveToken, clearToken, getToken } from "@/lib/api";
import type { AdminSession } from "@/types";

interface AuthContextValue {
  session:  AdminSession | null;
  loading:  boolean;
  login:    (email: string, password: string) => Promise<string | null>;
  logout:   () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router  = useRouter();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [loading, setLoading] = useState(true);

  // Rehydrate session from stored token on mount
  useEffect(() => {
    (async () => {
      const token = getToken();
      if (!token) { setLoading(false); return; }
      const result = await authApi.me();
      if (result.ok) {
        setSession(result.data.admin);
      } else {
        clearToken();
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<string | null> => {
    const result = await authApi.login(email, password);
    if (result.ok) {
      saveToken(result.data.session.token);
      setSession(result.data.session);
      return null; // no error
    }
    return result.error.message;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setSession(null);
    router.replace("/login");
  }, [router]);

  return (
    <AuthContext.Provider value={{ session, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
