import { repository } from "@/lib/repositories";
import { ApiError, handle, requireActor } from "@/lib/server/context";
import { assertTable, authorizeWrite, readable } from "@/lib/server/policy";

type Params = { params: Promise<{ table: string }> };

/** GET — rows of a tab the active role may read. */
export function GET(request: Request, { params }: Params) {
  return handle(async () => {
    const table = assertTable((await params).table);
    const actor = await requireActor(request);
    return readable(actor, table, await repository.list(table));
  });
}

/** POST { row } or { rows } — create master-data rows (checked per tab and role). */
export function POST(request: Request, { params }: Params) {
  return handle(async () => {
    const table = assertTable((await params).table);
    const actor = await requireActor(request);
    const body = (await request.json().catch(() => null)) as { row?: object; rows?: object[] } | null;
    const inputs = body?.rows ?? (body?.row ? [body.row] : null);
    if (!inputs || !Array.isArray(inputs) || inputs.length === 0 || inputs.length > 2000) throw new ApiError(400, "Data tidak sah.");

    const rows = [];
    for (const input of inputs) {
      if (typeof input !== "object" || input === null) throw new ApiError(400, "Data tidak sah.");
      rows.push((await authorizeWrite(actor, table, "create", null, input as Record<string, unknown>))!);
    }
    const created = await repository.createMany(table, rows as never[]);
    return body?.rows ? created : created[0];
  });
}
