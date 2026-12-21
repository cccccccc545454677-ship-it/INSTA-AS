import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import type { OutputType } from "./admin-posts_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ error: "دسترسی فقط برای مدیر اصلی مجاز است." }), { status: 403 });
    const rows = await db.selectFrom("posts as p").innerJoin("users as u", "u.id", "p.userId")
      .select(["p.id", "p.caption", "p.mediaUrl", "p.mediaType", "p.createdAt", "u.displayName as ownerName", "u.email as ownerEmail"])
      .orderBy("p.createdAt", "desc").limit(100).execute();
    const posts = rows.map(row => ({ ...row, id: String(row.id) }));
    return new Response(superjson.stringify({ posts } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "دریافت پست‌ها انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

