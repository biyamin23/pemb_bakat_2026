import { repository } from "./repositories";
import type { User } from "./types";

/** Who did it: a signed-in user, or just the No Gaji typed at a failed login. */
type Actor = Pick<User, "user_id" | "no_gaji"> | { user_id: null; no_gaji: string };

/** Appends one row to Audit_Logs. */
export async function writeAudit(actor: Actor, aksi: string, modul: string, butiran: string): Promise<void> {
  await repository.create("Audit_Logs", {
    user_id: actor.user_id,
    no_gaji: actor.no_gaji,
    aksi,
    modul,
    butiran,
    masa: new Date().toISOString(),
  });
}
