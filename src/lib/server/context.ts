import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { DATA_PROVIDER, repository, setServerRepository } from "../repositories";
import { sheetsRepository } from "../repositories/sheetsRepository";
import type { User, UserRole } from "../types";
import { WorkflowError, type Actor } from "../workflow";

/** An error with an HTTP status and a message safe to show users. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Points repository (and so workflow.ts / audit.ts) at Google Sheets for this server process. */
export function enableSheets(): void {
  if (DATA_PROVIDER !== "sheets") throw new ApiError(404, "API ini hanya aktif apabila DATA_PROVIDER=sheets.");
  setServerRepository(sheetsRepository);
}

// ── Session cookie ──────────────────────────────────────────────────────────

const COOKIE = "pb_session";
const SESSION_HOURS = 12;

function secret(): Uint8Array {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new ApiError(500, "SESSION_SECRET mesti sekurang-kurangnya 32 aksara.");
  return new TextEncoder().encode(value);
}

/** Signed JWT in an HTTP-only cookie. No Max-Age, so it ends when the browser closes; the JWT expires after 12 h. */
export async function startSession(userId: string): Promise<void> {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/** The signed-in, active user, or null. */
export async function sessionUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const user = payload.sub ? await repository.get("Users", payload.sub) : null;
    return user?.aktif ? user : null;
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<User> {
  const user = await sessionUser();
  if (!user) throw new ApiError(401, "Sesi tamat. Sila log masuk semula.");
  return user;
}

/**
 * The user acting through the role in the x-assignment-id header. The assignment must belong
 * to the signed-in user, so a browser can never claim a role it does not hold.
 */
export async function requireActor(request: Request): Promise<Actor & { assignments: UserRole[] }> {
  const user = await requireUser();
  const assignments = await repository.list("User_Roles", (r) => r.user_id === user.user_id);
  const wanted = request.headers.get("x-assignment-id");
  const active = assignments.find((a) => a.assignment_id === wanted) ?? assignments[0];
  if (!active) throw new ApiError(403, "Akaun ini belum diberi peranan.");
  return { user, role: active.role, unitId: active.unit_id, assignments };
}

// ── Login rate limiting (per server instance) ───────────────────────────────

const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, number[]>();

/** Allows `max` attempts per key in 15 minutes. Returns false when the limit is hit. */
export function allowAttempt(key: string, max: number): boolean {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= max) {
    attempts.set(key, recent);
    return false;
  }
  recent.push(now);
  attempts.set(key, recent);
  return true;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

// ── Route wrapper ───────────────────────────────────────────────────────────

/** Runs a handler with Sheets enabled and turns errors into JSON { error } responses. */
export async function handle(run: () => Promise<Response | unknown>): Promise<Response> {
  try {
    enableSheets();
    const result = await run();
    return result instanceof Response ? result : NextResponse.json(result ?? null);
  } catch (e) {
    // Let Next.js handle its own control-flow errors (e.g. cookies() during prerendering).
    unstable_rethrow(e);
    if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
    if (e instanceof WorkflowError) return NextResponse.json({ error: e.message }, { status: 400 });
    console.error("[api]", e);
    return NextResponse.json({ error: "Ralat pelayan. Sila cuba lagi." }, { status: 500 });
  }
}
