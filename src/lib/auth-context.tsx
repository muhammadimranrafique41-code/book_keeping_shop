"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

export type Role = "owner" | "manager" | "cashier" | "auditor";

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  roles: Role[];
  avatarColor: string;
  /** JWT access token issued by the backend (absent in demo mode). */
  accessToken?: string;
};

const STORAGE_KEY = "bks.session";

const LIVE_API = process.env.NEXT_PUBLIC_API_URL;

// Stable colours per role so avatars look the same in live and demo modes.
const ROLE_COLORS: Record<string, string> = {
  owner: "#f59e0b",
  manager: "#0ea5e9",
  cashier: "#14b8a6",
  auditor: "#a78bfa",
};

const DEMO_USERS: Record<string, AuthUser & { password: string }> = {
  owner: {
    id: "u-001",
    username: "owner",
    password: "demo",
    email: "alex.morgan@bks.shop",
    fullName: "Alex Morgan",
    roles: ["owner"],
    avatarColor: ROLE_COLORS.owner,
  },
  manager: {
    id: "u-002",
    username: "manager",
    password: "demo",
    email: "priya.shah@bks.shop",
    fullName: "Priya Shah",
    roles: ["manager"],
    avatarColor: ROLE_COLORS.manager,
  },
  cashier: {
    id: "u-003",
    username: "cashier",
    password: "demo",
    email: "diego.rivera@bks.shop",
    fullName: "Diego Rivera",
    roles: ["cashier"],
    avatarColor: ROLE_COLORS.cashier,
  },
  auditor: {
    id: "u-004",
    username: "auditor",
    password: "demo",
    email: "naomi.osei@bks.shop",
    fullName: "Naomi Osei",
    roles: ["auditor"],
    avatarColor: ROLE_COLORS.auditor,
  },
};

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
  /** True when the frontend is talking to a real backend. */
  liveMode: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AuthUser;
        // If we've moved between live and demo mode since the session was
        // saved, the old session is stale (live needs an accessToken; demo
        // shouldn't have one). Drop it rather than silently 401-ing every
        // write call.
        const sessionIsLive = Boolean(parsed.accessToken);
        const expectsLive = Boolean(LIVE_API);
        if (sessionIsLive === expectsLive) {
          setUser(parsed);
        } else {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    if (LIVE_API) {
      // ── Live backend ──────────────────────────────────────────────
      const res = await fetch(`${LIVE_API}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });

      const body = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: {
          accessToken: string;
          user: {
            id: string;
            username: string;
            email: string;
            fullName: string;
            roles: string[];
          };
        };
        error?: { message?: string };
      } | null;

      if (!res.ok || !body?.success || !body.data) {
        throw new Error(
          body?.error?.message ??
            (res.status === 401
              ? "Invalid username or password."
              : `Login failed (HTTP ${res.status}).`),
        );
      }

      const { accessToken, user: u } = body.data;
      const session: AuthUser = {
        id: u.id,
        username: u.username,
        email: u.email,
        fullName: u.fullName,
        roles: u.roles as Role[],
        avatarColor: ROLE_COLORS[u.roles[0]] ?? "#f59e0b",
        accessToken,
      };
      setUser(session);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      return session;
    }

    // ── Demo (offline) mode ──────────────────────────────────────────
    await new Promise((r) => setTimeout(r, 300));
    const found = DEMO_USERS[username.toLowerCase()];
    if (!found || found.password !== password) {
      throw new Error("Invalid credentials. Try owner / demo.");
    }
    const { password: _pw, ...safe } = found;
    setUser(safe);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
    return safe;
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }, []);

  const hasRole = useCallback(
    (...roles: Role[]) => {
      if (!user) return false;
      return roles.some((r) => user.roles.includes(r));
    },
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login,
      logout,
      hasRole,
      liveMode: Boolean(LIVE_API),
    }),
    [user, loading, login, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export const DEMO_CREDENTIALS = Object.values(DEMO_USERS).map((u) => ({
  username: u.username,
  fullName: u.fullName,
  roles: u.roles,
}));
