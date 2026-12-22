import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import type { OutputType } from "./notifications_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const rows = await db.selectFrom("notifications as n").innerJoin("users as u", "u.id", "n.actorId").select(["n.id", "n.type", "n.postId", "n.createdAt", "n.readAt", "n.actorId", "u.email", "u.displayName", "u.avatarUrl"]).where("n.recipientId", "=", user.id).where("n.actorId", "!=", user.id).orderBy("n.createdAt", "desc").limit(100).execute();
    const unread = await db.selectFrom("notifications").select(db.fn.countAll<number>().as("count")).where("recipientId", "=", user.id).where("readAt", "is", null).executeTakeFirstOrThrow();
    const notifications = rows.map(row => ({ id: String(row.id), type: row.type as "like" | "comment" | "follow", postId: row.postId === null ? null : String(row.postId), createdAt: row.createdAt, readAt: row.readAt, actorId: row.actorId, username: `user${row.actorId}`, displayName: row.displayName, avatarUrl: row.avatarUrl }));
    return new Response(superjson.stringify({ notifications, unreadCount: Number(unread.count) } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "دریافت اعلان‌ها انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } }); }
}
