import "server-only";
import { appendRows, deleteRow, readRows, updateRow } from "../google/sheets";
import { TABLE_KEYS, type TableMap, type TableName } from "../types";
import type { Repository } from "./repository";

/**
 * Google Sheets provider (server only). Same contract and id format as mockRepository,
 * so workflow.ts runs unchanged on the server.
 */

type Row = Record<string, unknown>;

function newId(table: TableName): string {
  return `${table.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`;
}

function withId<T extends TableName>(table: T, input: object): TableMap[T] {
  const row: Row = { ...input };
  const key = TABLE_KEYS[table];
  if (row[key] === undefined || row[key] === "") row[key] = newId(table);
  return row as unknown as TableMap[T];
}

const idOf = (table: TableName, row: object) => String((row as Row)[TABLE_KEYS[table]]);

export const sheetsRepository: Repository = {
  async list(table, filter) {
    const rows = await readRows(table);
    return filter ? rows.filter(filter) : rows;
  },

  async get(table, id) {
    return (await readRows(table)).find((r) => idOf(table, r) === id) ?? null;
  },

  async create(table, input) {
    const [row] = await this.createMany(table, [input]);
    return row;
  },

  async createMany(table, inputs) {
    const existing = new Set((await readRows(table)).map((r) => idOf(table, r)));
    const rows = inputs.map((input) => withId(table, input));
    for (const row of rows) {
      const id = idOf(table, row);
      if (existing.has(id)) throw new Error(`${table}: rekod dengan ${TABLE_KEYS[table]} "${id}" sudah wujud`);
      existing.add(id);
    }
    await appendRows(table, rows);
    return rows;
  },

  async update(table, id, patch) {
    const current = await this.get(table, id);
    if (!current) throw new Error(`${table}: rekod "${id}" tidak dijumpai`);
    const key = TABLE_KEYS[table];
    const next = { ...current, ...patch, [key]: (current as unknown as Row)[key] } as TableMap[typeof table];
    if (!(await updateRow(table, id, next))) throw new Error(`${table}: rekod "${id}" tidak dijumpai`);
    return next;
  },

  async remove(table, id) {
    return deleteRow(table, id);
  },
};
