import { authPayload } from "@/lib/server/authPayload";
import { handle, sessionUser } from "@/lib/server/context";

/** GET — the signed-in user with roles, or null when there is no valid session. Used on reload. */
export function GET() {
  return handle(async () => {
    const user = await sessionUser();
    return user ? authPayload(user) : null;
  });
}
