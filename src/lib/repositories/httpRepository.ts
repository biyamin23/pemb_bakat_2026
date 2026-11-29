import type { TableName } from "../types";
import type { Repository } from "./repository";

/**
 * Browser provider for DATA_PROVIDER=sheets: calls /api/data. The server checks the session
 * cookie and the role on every request and filters what each role may read.
 * Identical reads within READ_TTL_MS share one request; any write clears them.
 */
const READ_TTL_MS = 2_000;

let assignmentId: string | null = null;

/** The role assignment the user is acting as; sent so the server can verify and apply it. */
export function setActiveAssignment(id: string | null): void {
  assignmentId = id;
}

export function apiHeaders(json = true): HeadersInit {
  return { ...(json ? { "content-type": "application/json" } : {}), ...(assignmentId ? { "x-assignment-id": assignmentId } : {}) };
}

/** fetch + JSON with the server's Malay error message on failure. */
export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, headers: { ...apiHeaders(typeof init.body === "string"), ...init.headers }, cache: "no-store" });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error((body as { error?: string } | null)?.error ?? `Ralat pelayan (${res.status}).`);
  return body as T;
}

const reads = new Map<string, { at: number; promise: Promise<unknown> }>();

function cachedGet<T>(url: string): Promise<T> {
  const hit = reads.get(url);
  if (hit && Date.now() - hit.at < READ_TTL_MS) return hit.promise as Promise<T>;
  const promise = apiFetch<T>(url);
  reads.set(url, { at: Date.now(), promise });
  promise.catch(() => reads.delete(url));
  return promise.then((data) => structuredClone(data));
}

function write<T>(url: string, method: string, body?: unknown): Promise<T> {
  reads.clear();
  return apiFetch<T>(url, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

const tableUrl = (table: TableName) => `/api/data/${table}`;
const rowUrl = (table: TableName, id: string) => `/api/data/${table}/${encodeURIComponent(id)}`;

export const httpRepository: Repository = {
  async list(table, filter) {
    const rows = await cachedGet<never[]>(tableUrl(table));
    return filter ? rows.filter(filter) : rows;
  },
  async get(table, id) {
    try {
      return await cachedGet(rowUrl(table, id));
    } catch (e) {
      if ((e as Error).message.includes("tidak dijumpai")) return null;
      throw e;
    }
  },
  create: (table, row) => write(tableUrl(table), "POST", { row }),
  createMany: (table, rows) => write(tableUrl(table), "POST", { rows }),
  update: (table, id, patch) => write(rowUrl(table, id), "PATCH", { patch }),
  remove: async (table, id) => (await write<{ removed: boolean }>(rowUrl(table, id), "DELETE")).removed,
};

/** Clears cached reads after a server-side action changed data. */
export function clearReadCache(): void {
  reads.clear();
}
