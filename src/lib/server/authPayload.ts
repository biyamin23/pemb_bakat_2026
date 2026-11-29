import "server-only";
import { repository } from "../repositories";
import type { User, UserRole } from "../types";

export interface AuthPayload {
  user: User;
  assignments: UserRole[];
  unitNames: Record<string, string>;
}

/** What the browser needs after login or on reload: the user, their roles and unit names. */
export async function authPayload(user: User): Promise<AuthPayload> {
  const [assignments, units] = await Promise.all([
    repository.list("User_Roles", (r) => r.user_id === user.user_id),
    repository.list("Unit_Koku"),
  ]);
  return { user, assignments, unitNames: Object.fromEntries(units.map((u) => [u.unit_id, u.nama_unit])) };
}
