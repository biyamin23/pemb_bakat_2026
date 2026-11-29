import { writeAudit } from "@/lib/audit";
import { endSession, handle, sessionUser } from "@/lib/server/context";

/** POST — ends the session and audits it. */
export function POST() {
  return handle(async () => {
    const user = await sessionUser();
    if (user) await writeAudit(user, "LOGOUT", "AUTH", "Log keluar");
    await endSession();
    return { ok: true };
  });
}
