import { writeAudit } from "@/lib/audit";
import { repository } from "@/lib/repositories";
import { authPayload } from "@/lib/server/authPayload";
import { allowAttempt, ApiError, clientIp, handle, startSession } from "@/lib/server/context";
import { normalizeNoGaji } from "@/lib/utils/normalize";

/** POST { noGaji } — No Gaji login. Rate limited per IP and per No Gaji; every attempt is audited. */
export function POST(request: Request) {
  return handle(async () => {
    const body = (await request.json().catch(() => ({}))) as { noGaji?: unknown };
    const noGaji = normalizeNoGaji(typeof body.noGaji === "string" ? body.noGaji : "");
    if (!noGaji) throw new ApiError(400, "Sila masukkan No Gaji.");

    if (!allowAttempt(`ip:${clientIp(request)}`, 20) || !allowAttempt(`gaji:${noGaji}`, 8)) {
      // Best effort: the limit must hold even if Sheets is unavailable.
      await writeAudit({ user_id: null, no_gaji: noGaji }, "LOGIN_DISEKAT", "AUTH", "Terlalu banyak cubaan (rate limit)").catch(() => undefined);
      throw new ApiError(429, "Terlalu banyak cubaan log masuk. Sila cuba lagi selepas 15 minit.");
    }

    const [user] = await repository.list("Users", (u) => normalizeNoGaji(u.no_gaji) === noGaji);
    if (!user) {
      await writeAudit({ user_id: null, no_gaji: noGaji }, "LOGIN_GAGAL", "AUTH", "No Gaji tidak dijumpai");
      throw new ApiError(401, "No Gaji tidak dijumpai. Sila semak dan cuba lagi.");
    }
    if (!user.aktif) {
      await writeAudit(user, "LOGIN_GAGAL", "AUTH", "Akaun tidak aktif");
      throw new ApiError(403, "Akaun ini tidak aktif. Sila hubungi pentadbir sistem.");
    }
    const payload = await authPayload(user);
    if (payload.assignments.length === 0) {
      await writeAudit(user, "LOGIN_GAGAL", "AUTH", "Tiada peranan ditetapkan");
      throw new ApiError(403, "Akaun ini belum diberi peranan. Sila hubungi pentadbir sistem.");
    }

    await startSession(user.user_id);
    await writeAudit(user, "LOGIN", "AUTH", `Log masuk berjaya (${payload.assignments.length} peranan)`);
    return payload;
  });
}
