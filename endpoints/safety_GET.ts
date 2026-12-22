import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { OutputType } from "./safety_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const rows = await db.selectFrom("userBlocks").innerJoin("users", "users.id", "userBlocks.blockedId").leftJoin("profiles", "profiles.userId", "users.id").select(["users.id as userId", "users.displayName", "profiles.username"]).where("userBlocks.blockerId", "=", user.id).orderBy("users.displayName").execute();
    const blocked = rows.map(row => ({ userId: row.userId, displayName: row.displayName, username: row.username || row.displayName }));
    return new Response(superjson.stringify({ blocked } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "دریافت فهرست مسدودشده‌ها انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}