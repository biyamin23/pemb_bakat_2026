import { mockRepository } from "./mockRepository";
import type { Repository } from "./repository";

export type { KeyOf, Repository } from "./repository";
export { resetMockData } from "./mockRepository";

/**
 * The active data provider, chosen by DATA_PROVIDER (defaults to "mock").
 * Only "mock" exists until Phase 6 adds sheetsRepository ("sheets").
 * DATA_PROVIDER is server-only, so client code always gets the mock until then.
 */
const provider = process.env.DATA_PROVIDER ?? "mock";

/** True while running on mock data. The login page shows demo accounts only in this mode. */
export const IS_MOCK_PROVIDER = provider === "mock";

function select(): Repository {
  switch (provider) {
    case "mock":
      return mockRepository;
    default:
      throw new Error(`DATA_PROVIDER "${provider}" belum disokong (Fasa 6 akan menambah "sheets")`);
  }
}

export const repository: Repository = select();
