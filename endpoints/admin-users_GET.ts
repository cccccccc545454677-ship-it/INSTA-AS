import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import type { OutputType } from "./admin-users_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") throw new Error("دسترسی فقط برای مدیر اصلی مجاز است.");
    const rows = await db.selectFrom("users as u").leftJoin("profiles as p", "p.userId", "u.id").leftJoin("userBlocks as b", join => join.onRef("b.blockedId", "=", "u.id").on("b.blockerId", "=", user.id)).select(["u.id", "u.email", "u.displayName", "u.role", "u.createdAt", "p.username", "b.blockedId"]).orderBy("u.createdAt", "desc").limit(100).execute();
    const users = rows.map(row => ({ id: row.id, email: row.email, displayName: row.displayName, role: row.role, username: row.username, createdAt: row.createdAt, isBlocked: row.blockedId !== null }));
    return new Response(superjson.stringify({ users } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "دریافت کاربران انجام نشد." }), { status: 403, headers: { "Content-Type": "application/json" } });
  }
}

