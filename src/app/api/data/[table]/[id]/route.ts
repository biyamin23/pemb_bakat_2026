import { repository } from "@/lib/repositories";
import { ApiError, handle, requireActor } from "@/lib/server/context";
import { assertTable, authorizeWrite, readable } from "@/lib/server/policy";
import { TABLE_KEYS } from "@/lib/types";

type Params = { params: Promise<{ table: string; id: string }> };

async function load(request: Request, params: Params["params"]) {
  const { table: name, id } = await params;
  const table = assertTable(name);
  const actor = await requireActor(request);
  const row = await repository.get(table, id);
  // A row the role may not read is reported as missing.
  const [visible] = row ? await readable(actor, table, [row]) : [];
  if (!visible) throw new ApiError(404, "Rekod tidak dijumpai.");
  return { table, id, actor, row: visible as unknown as Record<string, unknown> };
}

/** GET — one row, if the active role may read it. */
export function GET(request: Request, { params }: Params) {
  return handle(async () => (await load(request, params)).row);
}

/** PATCH { patch } — update a master-data row (checked per tab and role). */
export function PATCH(request: Request, { params }: Params) {
  return handle(async () => {
    const { table, id, actor, row } = await load(request, params);
    const body = (await request.json().catch(() => null)) as { patch?: Record<string, unknown> } | null;
    if (!body?.patch || typeof body.patch !== "object") throw new ApiError(400, "Data tidak sah.");
    const merged = { ...row, ...body.patch, [TABLE_KEYS[table]]: row[TABLE_KEYS[table]] };
    const next = await authorizeWrite(actor, table, "update", row, merged);
    return repository.update(table, id, next as never);
  });
}

/** DELETE — remove a master-data row (checked per tab and role). */
export function DELETE(request: Request, { params }: Params) {
  return handle(async () => {
    const { table, id, actor, row } = await load(request, params);
    await authorizeWrite(actor, table, "remove", row, null);
    return { removed: await repository.remove(table, id) };
  });
}
