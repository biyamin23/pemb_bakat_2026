import "server-only";
import { sheets as sheetsApi, type sheets_v4 } from "@googleapis/sheets";
import { formatCell, headersOf, parseCell, SHEET_COLUMNS } from "../schema";
import { TABLE_KEYS, TABLE_NAMES, type TableMap, type TableName } from "../types";
import { env, googleAuth } from "./auth";

/**
 * Header-based access to the 13 tabs of GOOGLE_SHEET_ID.
 *
 * Rate limits: the Sheets API allows ~60 requests/minute for one Service Account, so all
 * tabs are read in ONE batchGet and cached for CACHE_MS; every write clears the cache.
 * Columns are matched by header text, so reordering columns in the Sheet is safe.
 */
const CACHE_MS = 20_000;

type Row = Record<string, unknown>;

interface TabData {
  /** Header text → 0-based column index, as found in the sheet. */
  columns: Map<string, number>;
  /** Parsed rows with their 1-based sheet row number. */
  rows: { rowNumber: number; data: Row; cells: unknown[] }[];
}

let api: sheets_v4.Sheets | null = null;
let cache: { at: number; tabs: Map<TableName, TabData> } | null = null;
let loading: Promise<Map<TableName, TabData>> | null = null;
let sheetIds: Map<string, number> | null = null;

function client(): sheets_v4.Sheets {
  api ??= sheetsApi({ version: "v4", auth: googleAuth() });
  return api;
}

const spreadsheetId = () => env("GOOGLE_SHEET_ID");

function columnLetter(index: number): string {
  let s = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function parseTab(table: TableName, values: unknown[][]): TabData {
  const [header = [], ...body] = values;
  const columns = new Map(header.map((h, i) => [String(h).trim(), i]));
  const missing = headersOf(table).filter((h) => !columns.has(h));
  if (missing.length > 0) throw new Error(`Tab ${table} tiada lajur: ${missing.join(", ")}. Jalankan npm run init-sheets.`);
  const kinds = SHEET_COLUMNS[table];
  const rows = body
    .map((cells, i) => {
      const data: Row = {};
      for (const [name, kind] of Object.entries(kinds)) {
        const value = parseCell(kind, cells[columns.get(name)!]);
        if (value !== undefined) data[name] = value;
      }
      return { rowNumber: i + 2, data, cells };
    })
    .filter((r) => String(r.data[TABLE_KEYS[table]] ?? "") !== ""); // skip blank rows
  return { columns, rows };
}

async function loadAll(): Promise<Map<TableName, TabData>> {
  const res = await client().spreadsheets.values.batchGet({
    spreadsheetId: spreadsheetId(),
    ranges: TABLE_NAMES.map((t) => `'${t}'`),
    valueRenderOption: "UNFORMATTED_VALUE",
  });
  const tabs = new Map<TableName, TabData>();
  TABLE_NAMES.forEach((table, i) => tabs.set(table, parseTab(table, (res.data.valueRanges?.[i]?.values ?? []) as unknown[][])));
  return tabs;
}

/** All tabs, from cache when fresh. Concurrent callers share one in-flight request. */
async function workbook(): Promise<Map<TableName, TabData>> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.tabs;
  loading ??= loadAll()
    .then((tabs) => {
      cache = { at: Date.now(), tabs };
      return tabs;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

function invalidate(): void {
  cache = null;
}

/** Row → cell texts. Starts from the existing cells so columns the app does not know are kept. */
function toCells<T extends TableName>(table: T, tab: TabData, row: Row, existing: unknown[] = []): string[] {
  const width = Math.max(...tab.columns.values(), existing.length - 1) + 1;
  const cells = Array.from({ length: width }, (_, i) => (existing[i] === undefined || existing[i] === null ? "" : String(existing[i])));
  for (const [name, kind] of Object.entries(SHEET_COLUMNS[table])) cells[tab.columns.get(name)!] = formatCell(kind, row[name]);
  return cells;
}

export async function readRows<T extends TableName>(table: T): Promise<TableMap[T][]> {
  const tab = (await workbook()).get(table)!;
  return tab.rows.map((r) => structuredClone(r.data) as unknown as TableMap[T]);
}

export async function appendRows<T extends TableName>(table: T, rows: TableMap[T][]): Promise<void> {
  if (rows.length === 0) return;
  const tab = (await workbook()).get(table)!;
  await client().spreadsheets.values.append({
    spreadsheetId: spreadsheetId(),
    range: `'${table}'!A1`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: rows.map((r) => toCells(table, tab, r as unknown as Row)) },
  });
  invalidate();
}

/** Finds the row on a fresh read, so the row number cannot be stale. */
async function freshRow(table: TableName, id: string) {
  invalidate();
  const tab = (await workbook()).get(table)!;
  const key = TABLE_KEYS[table];
  return { tab, row: tab.rows.find((r) => String(r.data[key]) === id) };
}

export async function updateRow<T extends TableName>(table: T, id: string, next: TableMap[T]): Promise<boolean> {
  const { tab, row } = await freshRow(table, id);
  if (!row) return false;
  const cells = toCells(table, tab, next as unknown as Row, row.cells);
  await client().spreadsheets.values.update({
    spreadsheetId: spreadsheetId(),
    range: `'${table}'!A${row.rowNumber}:${columnLetter(cells.length - 1)}${row.rowNumber}`,
    valueInputOption: "RAW",
    requestBody: { values: [cells] },
  });
  invalidate();
  return true;
}

async function sheetIdOf(table: TableName): Promise<number> {
  if (!sheetIds) {
    const meta = await client().spreadsheets.get({ spreadsheetId: spreadsheetId(), fields: "sheets.properties" });
    sheetIds = new Map((meta.data.sheets ?? []).map((s) => [s.properties!.title!, s.properties!.sheetId!]));
  }
  const id = sheetIds.get(table);
  if (id === undefined) throw new Error(`Tab ${table} tidak wujud.`);
  return id;
}

export async function deleteRow(table: TableName, id: string): Promise<boolean> {
  const { row } = await freshRow(table, id);
  if (!row) return false;
  await client().spreadsheets.batchUpdate({
    spreadsheetId: spreadsheetId(),
    requestBody: {
      requests: [
        {
          deleteDimension: {
            range: { sheetId: await sheetIdOf(table), dimension: "ROWS", startIndex: row.rowNumber - 1, endIndex: row.rowNumber },
          },
        },
      ],
    },
  });
  invalidate();
  return true;
}
