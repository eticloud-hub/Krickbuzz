"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import { api } from "@/lib/api/client";
import type {
  AuthUser,
  LoginRequest,
  OtpVerifyPayload,
  SignupRequest,
} from "@/types/contract";

const STORAGE_KEY = "krikbuzz_auth_v1";

interface StoredAuth {
  token: string;
  user: AuthUser;
}

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  hydrated: boolean;
  login: (payload: LoginRequest) => Promise<AuthUser>;
  verifyOtp: (payload: OtpVerifyPayload) => Promise<AuthUser>;
  signup: (payload: SignupRequest) => Promise<AuthUser>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function subscribeAuth(callback: () => void): () => void {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      callback();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getRawSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

const emptySubscribe = () => () => {};

function parseStoredAuth(raw: string | null): StoredAuth | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredAuth>;
    if (
      typeof parsed.token === "string" &&
      parsed.user &&
      typeof parsed.user.id === "string" &&
      typeof parsed.user.email === "string" &&
      typeof parsed.user.name === "string"
    ) {
      return { token: parsed.token, user: parsed.user };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredAuth(data: StoredAuth | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!data) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage quota or privacy mode errors
  }
  emitChange();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const raw = useSyncExternalStore(
    subscribeAuth,
    getRawSnapshot,
    getServerSnapshot
  );
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const session = useMemo(() => parseStoredAuth(raw), [raw]);
  const token = session?.token ?? null;
  const user = session?.user ?? null;

  const login = useCallback(async (payload: LoginRequest): Promise<AuthUser> => {
    const response = await api.login(payload);
    writeStoredAuth({ token: response.token, user: response.user });
    return response.user;
  }, []);

  const verifyOtp = useCallback(
    async (payload: OtpVerifyPayload): Promise<AuthUser> => {
      const response = await api.verifyOtp(payload);
      writeStoredAuth({ token: response.token, user: response.user });
      return response.user;
    },
    []
  );

  const signup = useCallback(
    async (payload: SignupRequest): Promise<AuthUser> => {
      const response = await api.signup(payload);
      writeStoredAuth({ token: response.token, user: response.user });
      return response.user;
    },
    []
  );

  const logout = useCallback(() => {
    writeStoredAuth(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === "admin",
      hydrated,
      login,
      verifyOtp,
      signup,
      logout,
    }),
    [user, token, hydrated, login, verifyOtp, signup, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
