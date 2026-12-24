/**
 * Client-side authentication context.
 *
 * Student/guest session is stored in sessionStorage (cleared on tab close).
 * This is NOT used to gate server-side data — it only drives UX routing and
 * UI state. Admin auth is entirely server-side (HTTP-only cookies).
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

// ── Types ──────────────────────────────────────────────────────────────────

export type UserRole = "student" | "guest" | null;

export interface UserSession {
  role: UserRole;
  name: string | null;
  email: string | null;
  studentId: string | null;
}

interface AuthContextValue {
  session: UserSession;
  /** True once sessionStorage has been read on the client. False during SSR/first render. */
  isHydrated: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  loginAsGuest: () => void;
  loginAsStudent: (user: {
    name: string;
    email: string;
    studentId?: string;
  }) => void;
  logout: () => void;
}

// ── Storage key ────────────────────────────────────────────────────────────

const SESSION_KEY = "cn.user_session";

const DEFAULT_SESSION: UserSession = {
  role: null,
  name: null,
  email: null,
  studentId: null,
};

function readSession(): UserSession {
  if (typeof window === "undefined") return DEFAULT_SESSION;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT_SESSION;
    return JSON.parse(raw) as UserSession;
  } catch {
    return DEFAULT_SESSION;
  }
}

function writeSession(s: UserSession) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
  } catch { /* ignore */ }
}

function clearSession() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
}

// ── Context ────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<UserSession>(DEFAULT_SESSION);
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate from sessionStorage on mount
  useEffect(() => {
    setSession(readSession());
    setIsHydrated(true);
  }, []);

  const loginAsGuest = useCallback(() => {
    const s: UserSession = {
      role: "guest",
      name: "Guest",
      email: null,
      studentId: null,
    };
    writeSession(s);
    setSession(s);
  }, []);

  const loginAsStudent = useCallback(
    (user: { name: string; email: string; studentId?: string }) => {
      const s: UserSession = {
        role: "student",
        name: user.name,
        email: user.email,
        studentId: user.studentId ?? null,
      };
      writeSession(s);
      setSession(s);
    },
    [],
  );

  const logout = useCallback(() => {
    clearSession();
    setSession(DEFAULT_SESSION);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        isHydrated,
        isAuthenticated: session.role === "student",
        isGuest: session.role === "guest",
        loginAsGuest,
        loginAsStudent,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

// ── Auth service stub ──────────────────────────────────────────────────────
// Replace the bodies of these functions with real backend calls when you wire
// up Firebase / Supabase / your own API. The route files only call these
// functions — they will not need to change.

export interface LoginParams {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterParams {
  name: string;
  email: string;
  phone: string;
  password: string;
  studentId?: string;
  department?: string;
  year?: string;
}

export type AuthResult =
  | { ok: true; user: { name: string; email: string; studentId?: string } }
  | { ok: false; error: string };

/**
 * Authenticate a student with email + password.
 * STUB — replace with real backend call.
 */
export async function authServiceLogin(
  params: LoginParams,
): Promise<AuthResult> {
  // TODO: Replace with real API call, e.g.:
  // const res = await fetch("/api/auth/login", { method: "POST", body: JSON.stringify(params) });
  // const data = await res.json();

  // Demo-only: accept any email with password length >= 6
  await new Promise((r) => setTimeout(r, 800)); // simulate network
  if (params.password.length < 6) {
    return { ok: false, error: "Invalid email or password." };
  }
  const name = params.email.split("@")[0] ?? "Student";
  return {
    ok: true,
    user: { name, email: params.email },
  };
}

/**
 * Register a new student account.
 * STUB — replace with real backend call.
 */
export async function authServiceRegister(
  params: RegisterParams,
): Promise<AuthResult> {
  // TODO: Replace with real API call
  await new Promise((r) => setTimeout(r, 1000));
  if (params.password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }
  return {
    ok: true,
    user: {
      name: params.name,
      email: params.email,
      studentId: params.studentId,
    },
  };
}
