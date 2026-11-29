"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { writeAudit } from "@/lib/audit";
import { ROLE_LABELS } from "@/lib/permissions";
import { IS_MOCK_PROVIDER, repository } from "@/lib/repositories";
import { apiFetch, clearReadCache, setActiveAssignment } from "@/lib/repositories/httpRepository";
import type { Role, User, UserRole } from "@/lib/types";
import { normalizeNoGaji } from "@/lib/utils/normalize";
import type { Actor } from "@/lib/workflow";

/**
 * Signed-in session.
 * - mock mode: checks No Gaji against mock data in the browser.
 * - sheets mode: /api/auth/login sets an HTTP-only session cookie (rate limited, audited on
 *   the server); /api/auth/me restores it on reload; /api/auth/logout ends it.
 * The active role/unit is remembered per tab in sessionStorage and sent with every API call;
 * the server checks it belongs to the signed-in user.
 */

const SESSION_KEY = "pb-mrsm-session-v1";

interface StoredSession {
  user_id: string;
  assignment_id: string;
}

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export type LoginResult = { ok: true } | { ok: false; error: string };

interface AuthState {
  status: AuthStatus;
  user: User | null;
  /** Every role/unit the user holds (User_Roles rows). */
  assignments: UserRole[];
  /** The role/unit the user is currently acting as. */
  active: UserRole | null;
  /** unit_id → nama_unit, for labelling assignments. */
  unitNames: Record<string, string>;
}

interface AuthContextValue extends AuthState {
  activeRole: Role | null;
  login: (noGaji: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  switchAssignment: (assignmentId: string) => void;
}

interface Payload {
  user: User;
  assignments: UserRole[];
  unitNames: Record<string, string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ANONYMOUS: AuthState = { status: "anonymous", user: null, assignments: [], active: null, unitNames: {} };

function readSession(): StoredSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

function writeSession(session: StoredSession | null): void {
  try {
    if (session) window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage blocked: the session lasts until the page reloads.
  }
}

/** Builds the signed-in state and makes the chosen assignment the one API calls act as. */
function toState(payload: Payload, preferredAssignmentId?: string): AuthState {
  const active = payload.assignments.find((a) => a.assignment_id === preferredAssignmentId) ?? payload.assignments[0];
  setActiveAssignment(active.assignment_id);
  writeSession({ user_id: payload.user.user_id, assignment_id: active.assignment_id });
  return { status: "authenticated", ...payload, active };
}

// ── Mock backend (browser data) ─────────────────────────────────────────────

function audit(user: User | null, noGaji: string, aksi: string, butiran: string): Promise<void> {
  return writeAudit({ user_id: user?.user_id ?? null, no_gaji: noGaji }, aksi, "AUTH", butiran);
}

async function mockPayload(user: User): Promise<Payload | null> {
  const [assignments, units] = await Promise.all([
    repository.list("User_Roles", (r) => r.user_id === user.user_id),
    repository.list("Unit_Koku"),
  ]);
  if (assignments.length === 0) return null;
  return { user, assignments, unitNames: Object.fromEntries(units.map((u) => [u.unit_id, u.nama_unit])) };
}

const mockBackend = {
  async restore(session: StoredSession | null): Promise<Payload | null> {
    if (!session) return null;
    const user = await repository.get("Users", session.user_id);
    return user?.aktif ? mockPayload(user) : null;
  },
  async login(input: string): Promise<Payload | string> {
    const noGaji = normalizeNoGaji(input);
    if (!noGaji) return "Sila masukkan No Gaji.";
    const [user] = await repository.list("Users", (u) => normalizeNoGaji(u.no_gaji) === noGaji);
    if (!user) {
      await audit(null, noGaji, "LOGIN_GAGAL", "No Gaji tidak dijumpai");
      return "No Gaji tidak dijumpai. Sila semak dan cuba lagi.";
    }
    if (!user.aktif) {
      await audit(user, noGaji, "LOGIN_GAGAL", "Akaun tidak aktif");
      return "Akaun ini tidak aktif. Sila hubungi pentadbir sistem.";
    }
    const payload = await mockPayload(user);
    if (!payload) {
      await audit(user, noGaji, "LOGIN_GAGAL", "Tiada peranan ditetapkan");
      return "Akaun ini belum diberi peranan. Sila hubungi pentadbir sistem.";
    }
    await audit(user, noGaji, "LOGIN", `Log masuk berjaya (${payload.assignments.length} peranan)`);
    return payload;
  },
  async logout(user: User | null): Promise<void> {
    if (user) await audit(user, user.no_gaji, "LOGOUT", "Log keluar");
  },
};

// ── Server backend (Google Sheets, HTTP-only cookie) ────────────────────────

const serverBackend = {
  async restore(): Promise<Payload | null> {
    try {
      return await apiFetch<Payload>("/api/auth/me");
    } catch {
      return null;
    }
  },
  async login(noGaji: string): Promise<Payload | string> {
    try {
      return await apiFetch<Payload>("/api/auth/login", { method: "POST", body: JSON.stringify({ noGaji }) });
    } catch (e) {
      return (e as Error).message;
    }
  },
  async logout(): Promise<void> {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
  },
};

const backend = IS_MOCK_PROVIDER ? mockBackend : serverBackend;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...ANONYMOUS, status: "loading" });

  // Restore this tab's session (mock: sessionStorage; sheets: the session cookie).
  useEffect(() => {
    let cancelled = false;
    const session = readSession();
    backend.restore(session).then((payload) => {
      if (cancelled) return;
      if (payload && payload.assignments.length > 0) {
        setState(toState(payload, session?.assignment_id));
      } else {
        writeSession(null);
        setActiveAssignment(null);
        setState(ANONYMOUS);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (input: string): Promise<LoginResult> => {
    const result = await backend.login(input);
    if (typeof result === "string") return { ok: false, error: result };
    clearReadCache();
    setState(toState(result));
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    await backend.logout(state.user);
    writeSession(null);
    setActiveAssignment(null);
    clearReadCache();
    setState(ANONYMOUS);
  }, [state.user]);

  const switchAssignment = useCallback((assignmentId: string) => {
    setState((prev) => {
      const active = prev.assignments.find((a) => a.assignment_id === assignmentId);
      if (!active || !prev.user) return prev;
      // What the server lets a user read depends on the active role.
      setActiveAssignment(active.assignment_id);
      clearReadCache();
      writeSession({ user_id: prev.user.user_id, assignment_id: active.assignment_id });
      return { ...prev, active };
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, activeRole: state.active?.role ?? null, login, logout, switchAssignment }),
    [state, login, logout, switchAssignment],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** "Penasihat Kelab & Persatuan · Persatuan Bahasa Melayu" — role, plus unit when set. */
export function assignmentLabel(assignment: UserRole, unitNames: Record<string, string>): string {
  const role = ROLE_LABELS[assignment.role];
  const unit = assignment.unit_id ? unitNames[assignment.unit_id] : null;
  return unit ? `${role} · ${unit}` : role;
}

/** The signed-in user acting through the active role, for workflow calls. Null until signed in. */
export function useActor(): Actor | null {
  const { user, active } = useAuth();
  return user && active ? { user, role: active.role, unitId: active.unit_id } : null;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth mesti digunakan di dalam <AuthProvider>");
  return context;
}
