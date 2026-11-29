import type { TABLE_KEYS, TableMap, TableName } from "../types";

/** Primary-key column name of a tab. */
export type KeyOf<T extends TableName> = (typeof TABLE_KEYS)[T];

/**
 * The data-access contract every provider implements. UI code depends on this only,
 * so mockRepository (Phases 0–5) and sheetsRepository (Phase 6) are interchangeable.
 * All methods are async because the Sheets provider is.
 */
export interface Repository {
  /** All rows of a tab, optionally filtered. */
  list<T extends TableName>(table: T, filter?: (row: TableMap[T]) => boolean): Promise<TableMap[T][]>;
  /** One row by its primary key, or null. */
  get<T extends TableName>(table: T, id: string): Promise<TableMap[T] | null>;
  /** Insert a row. A missing primary key is generated; a duplicate key throws. */
  create<T extends TableName>(table: T, row: TableMap[T] | Omit<TableMap[T], KeyOf<T>>): Promise<TableMap[T]>;
  /** Insert several rows in one write (bulk import). Same rules as create. */
  createMany<T extends TableName>(table: T, rows: (TableMap[T] | Omit<TableMap[T], KeyOf<T>>)[]): Promise<TableMap[T][]>;
  /** Merge fields into an existing row. The primary key cannot change. Throws if not found. */
  update<T extends TableName>(table: T, id: string, patch: Partial<TableMap[T]>): Promise<TableMap[T]>;
  /** Delete a row. Returns false if it did not exist. */
  remove(table: TableName, id: string): Promise<boolean>;
}
