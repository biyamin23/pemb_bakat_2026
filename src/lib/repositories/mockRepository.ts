import { seedData } from "../mock-data";
import { TABLE_KEYS, type TableMap, type TableName } from "../types";
import type { KeyOf, Repository } from "./repository";

/**
 * In-browser mock provider for Phases 0–5.
 * Changes persist in localStorage so they survive a refresh while testing the UI.
 * Where localStorage is unavailable (server rendering, private mode) it falls back to memory.
 * Call resetMockData() to go back to the seed data.
 */

const STORAGE_KEY = "pb-mrsm-mock-v1";

type Store = { [T in TableName]: TableMap[T][] };

let memory: Store | null = null;

function clone<V>(value: V): V {
  return structuredClone(value);
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function load(): Store {
  if (memory) return memory;
  const saved = storage()?.getItem(STORAGE_KEY);
  if (saved) {
    try {
      memory = { ...clone(seedData), ...(JSON.parse(saved) as Partial<Store>) };
      return memory;
    } catch {
      // Corrupt data: fall through to the seed.
    }
  }
  memory = clone(seedData);
  return memory;
}

function save(store: Store): void {
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Quota exceeded or blocked: keep working from memory.
  }
}

function keyOf<T extends TableName>(table: T): KeyOf<T> {
  return TABLE_KEYS[table];
}

/** Rows viewed as plain records, for reading and writing the key column generically. */
type Row = Record<string, unknown>;

function idOf(table: TableName, row: object): string {
  return String((row as Row)[keyOf(table)]);
}

function newId(table: TableName): string {
  return `${table.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`;
}

/** Restore the seed data and clear saved changes. */
export function resetMockData(): void {
  memory = clone(seedData);
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export const mockRepository: Repository = {
  async list(table, filter) {
    const rows = load()[table];
    return clone(filter ? rows.filter(filter) : rows);
  },

  async get(table, id) {
    const row = load()[table].find((r) => idOf(table, r) === id);
    return row ? clone(row) : null;
  },

  async create(table, input) {
    const store = load();
    const key = keyOf(table);
    const row: Row = { ...input };
    if (row[key] === undefined || row[key] === "") row[key] = newId(table);

    const id = idOf(table, row);
    if (store[table].some((r) => idOf(table, r) === id)) {
      throw new Error(`${table}: rekod dengan ${key} "${id}" sudah wujud`);
    }
    (store[table] as unknown as Row[]).push(clone(row));
    save(store);
    return clone(row) as unknown as TableMap[typeof table];
  },

  async update(table, id, patch) {
    const store = load();
    const rows = store[table] as unknown as Row[];
    const index = rows.findIndex((r) => idOf(table, r) === id);
    if (index === -1) throw new Error(`${table}: rekod "${id}" tidak dijumpai`);

    const key = keyOf(table);
    const updated: Row = { ...rows[index], ...patch, [key]: rows[index][key] };
    rows[index] = updated;
    save(store);
    return clone(updated) as unknown as TableMap[typeof table];
  },

  async remove(table, id) {
    const store = load();
    const rows = store[table] as unknown as Row[];
    const index = rows.findIndex((r) => idOf(table, r) === id);
    if (index === -1) return false;
    rows.splice(index, 1);
    save(store);
    return true;
  },
};
