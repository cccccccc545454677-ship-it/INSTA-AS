import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import type { OutputType } from "./admin-stats_GET.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") throw new Error("دسترسی فقط برای مدیر اصلی مجاز است.");
    const activeSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [users, posts, active, reports] = await Promise.all([
      db.selectFrom("users").select(db.fn.countAll<number>().as("count")).executeTakeFirstOrThrow(),
      db.selectFrom("posts").select(db.fn.countAll<number>().as("count")).executeTakeFirstOrThrow(),
      db.selectFrom("sessions").select("userId").distinct().where("lastAccessed", ">=", activeSince).execute(),
      db.selectFrom("userReports").select(db.fn.countAll<number>().as("count")).where("status", "=", "pending").executeTakeFirstOrThrow(),
    ]);
    const stats = { totalUsers: Number(users.count), totalPosts: Number(posts.count), activeUsers30d: active.length, pendingReports: Number(reports.count) };
    return new Response(superjson.stringify({ stats } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "دریافت آمار مدیریت انجام نشد." }), { status: 403, headers: { "Content-Type": "application/json" } });
  }
}

