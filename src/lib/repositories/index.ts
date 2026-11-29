import { httpRepository } from "./httpRepository";
import { mockRepository } from "./mockRepository";
import type { Repository } from "./repository";

export type { KeyOf, Repository } from "./repository";
export { resetMockData } from "./mockRepository";

/**
 * DATA_PROVIDER (exposed to the browser as NEXT_PUBLIC_DATA_PROVIDER by next.config.ts):
 * - "mock"   — sample data in the browser (localStorage); demo and training.
 * - "sheets" — Google Sheets. The browser uses httpRepository (/api/data); API routes swap
 *              in sheetsRepository with setServerRepository(), so workflow.ts runs on the server.
 */
export const DATA_PROVIDER: "mock" | "sheets" = process.env.NEXT_PUBLIC_DATA_PROVIDER === "sheets" ? "sheets" : "mock";

/** True while running on mock data. The login page shows demo accounts only in this mode. */
export const IS_MOCK_PROVIDER = DATA_PROVIDER === "mock";

let active: Repository = IS_MOCK_PROVIDER ? mockRepository : httpRepository;

/** Server only: route every repository call (including workflow.ts and audit.ts) to this provider. */
export function setServerRepository(provider: Repository): void {
  active = provider;
}

/** The active data provider. Delegates on every call so the server can swap it in. */
export const repository: Repository = {
  list: (table, filter) => active.list(table, filter),
  get: (table, id) => active.get(table, id),
  create: (table, row) => active.create(table, row),
  createMany: (table, rows) => active.createMany(table, rows),
  update: (table, id, patch) => active.update(table, id, patch),
  remove: (table, id) => active.remove(table, id),
};
