import { authPayload } from "@/lib/server/authPayload";
import { handle, requireUser } from "@/lib/server/context";

/** GET — the signed-in user with roles, or 401. Used to restore the session on reload. */
export function GET() {
  return handle(async () => authPayload(await requireUser()));
}
