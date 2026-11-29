"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { writeAudit } from "@/lib/audit";
import { ROLE_LABELS } from "@/lib/permissions";
import { repository } from "@/lib/repositories";
import type { Role, User, UserRole } from "@/lib/types";
import { normalizeNoGaji } from "@/lib/utils/normalize";
import type { Actor } from "@/lib/workflow";

/**
 * Client-side session for Phases 1–5 (mock data).
 * The session lives in sessionStorage, so it survives a refresh but ends when the tab closes.
 * Phase 6 replaces this storage with an HTTP-only cookie and server-side rate limiting;
 * the context API stays the same.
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

function audit(user: User | null, noGaji: string, aksi: string, butiran: string): Promise<void> {
  return writeAudit({ user_id: user?.user_id ?? null, no_gaji: noGaji }, aksi, "AUTH", butiran);
}

/** Loads a user's roles and unit names. Returns null if the user cannot sign in. */
async function loadAuthState(user: User, preferredAssignmentId?: string): Promise<AuthState | null> {
  const [assignments, units] = await Promise.all([
    repository.list("User_Roles", (r) => r.user_id === user.user_id),
    repository.list("Unit_Koku"),
  ]);
  if (assignments.length === 0) return null;
  const active = assignments.find((a) => a.assignment_id === preferredAssignmentId) ?? assignments[0];
  return {
    status: "authenticated",
    user,
    assignments,
    active,
    unitNames: Object.fromEntries(units.map((u) => [u.unit_id, u.nama_unit])),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ ...ANONYMOUS, status: "loading" });

  // Restore the session saved in this tab.
  useEffect(() => {
    let cancelled = false;
    const session = readSession();
    const restore = async (): Promise<AuthState> => {
      if (!session) return ANONYMOUS;
      const user = await repository.get("Users", session.user_id);
      if (!user?.aktif) return ANONYMOUS;
      return (await loadAuthState(user, session.assignment_id)) ?? ANONYMOUS;
    };
    restore().then((next) => {
      if (cancelled) return;
      if (next.status === "anonymous") writeSession(null);
      setState(next);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (input: string): Promise<LoginResult> => {
    const noGaji = normalizeNoGaji(input);
    if (!noGaji) return { ok: false, error: "Sila masukkan No Gaji." };

    const [user] = await repository.list("Users", (u) => normalizeNoGaji(u.no_gaji) === noGaji);
    if (!user) {
      await audit(null, noGaji, "LOGIN_GAGAL", "No Gaji tidak dijumpai");
      return { ok: false, error: "No Gaji tidak dijumpai. Sila semak dan cuba lagi." };
    }
    if (!user.aktif) {
      await audit(user, noGaji, "LOGIN_GAGAL", "Akaun tidak aktif");
      return { ok: false, error: "Akaun ini tidak aktif. Sila hubungi pentadbir sistem." };
    }

    const next = await loadAuthState(user);
    if (!next) {
      await audit(user, noGaji, "LOGIN_GAGAL", "Tiada peranan ditetapkan");
      return { ok: false, error: "Akaun ini belum diberi peranan. Sila hubungi pentadbir sistem." };
    }

    await audit(user, noGaji, "LOGIN", `Log masuk berjaya (${next.assignments.length} peranan)`);
    writeSession({ user_id: user.user_id, assignment_id: next.active!.assignment_id });
    setState(next);
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    if (state.user) await audit(state.user, state.user.no_gaji, "LOGOUT", "Log keluar");
    writeSession(null);
    setState(ANONYMOUS);
  }, [state.user]);

  const switchAssignment = useCallback((assignmentId: string) => {
    setState((prev) => {
      const active = prev.assignments.find((a) => a.assignment_id === assignmentId);
      if (!active || !prev.user) return prev;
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
