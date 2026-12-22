import superjson from "superjson";
import { z } from "zod";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const parsed = z.object({ userId: z.coerce.number().int().positive().optional() }).parse({ userId: new URL(request.url).searchParams.get("userId") || undefined });
    const blocks = await db.selectFrom("userBlocks").select(["blockerId", "blockedId"]).where(eb => eb.or([eb("blockerId", "=", user.id), eb("blockedId", "=", user.id)])).execute();
    const unavailable = new Set(blocks.map(row => Number(row.blockerId === user.id ? row.blockedId : row.blockerId)));
    const contactsRows = await db.selectFrom("users as u").leftJoin("profiles as p", "p.userId", "u.id").select(["u.id as userId", "u.email", "u.displayName", "u.avatarUrl", "p.username"]).where("u.id", "!=", user.id).orderBy("u.displayName").limit(100).execute();
    const contacts = contactsRows.filter(row => !unavailable.has(row.userId)).map(row => ({ userId: row.userId, username: row.username || `user${row.userId}`, displayName: row.displayName, avatarUrl: row.avatarUrl }));
    if (!parsed.userId) return new Response(superjson.stringify({ contacts, messages: [], selectedUserId: null }), { headers: { "Content-Type": "application/json" } });
    if (parsed.userId === user.id || unavailable.has(parsed.userId) || !contacts.some(contact => contact.userId === parsed.userId)) return new Response(superjson.stringify({ error: "این گفت‌وگو در دسترس نیست." }), { status: 403, headers: { "Content-Type": "application/json" } });
    await db.updateTable("messages").set({ readAt: new Date() }).where("senderId", "=", String(parsed.userId)).where("receiverId", "=", String(user.id)).where("readAt", "is", null).execute();
    const rows = await db.selectFrom("messages").select(["id", "senderId", "receiverId", "body", "createdAt", "readAt"]).where(eb => eb.or([eb.and([eb("senderId", "=", String(user.id)), eb("receiverId", "=", String(parsed.userId!))]), eb.and([eb("senderId", "=", String(parsed.userId!)), eb("receiverId", "=", String(user.id))])])).orderBy("createdAt", "asc").limit(300).execute();
    return new Response(superjson.stringify({ contacts, messages: rows.map(row => ({ ...row, id: String(row.id), senderId: Number(row.senderId), receiverId: Number(row.receiverId) })), selectedUserId: parsed.userId }), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "دریافت پیام‌ها انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } }); }
}
