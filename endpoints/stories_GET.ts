import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import type { OutputType } from "./stories_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const now = new Date();
    const friends = await db.selectFrom("closeFriends").select("friendId").where("ownerId", "=", user.id).execute();
    const friendIds = friends.map(row => row.friendId);
    const rows = await db.selectFrom("stories as s").innerJoin("users as u", "u.id", "s.userId").leftJoin("profiles as p", "p.userId", "u.id").select(["s.id", "s.userId", "s.mediaUrl", "s.mediaType", "s.visibility", "s.createdAt", "s.expiresAt", "u.displayName", "u.avatarUrl", "u.email", "p.username"]).where("s.expiresAt", ">", now).where(eb => eb.or([eb("s.userId", "=", user.id), eb("s.visibility", "=", "public"), friendIds.length ? eb.and([eb("s.visibility", "=", "close_friends"), eb("s.userId", "in", friendIds)]) : eb("s.userId", "=", user.id)])).orderBy("s.createdAt", "desc").limit(200).execute();
    const blocked = await db.selectFrom("userBlocks").select(["blockerId", "blockedId"]).where(eb => eb.or([eb("blockerId", "=", user.id), eb("blockedId", "=", user.id)])).execute();
    const hidden = new Set(blocked.map(row => Number(row.blockerId === user.id ? row.blockedId : row.blockerId)));
    const stories = rows.filter(row => row.userId === user.id || !hidden.has(row.userId)).map(row => ({ id: String(row.id), userId: row.userId, username: row.username || `user${row.userId}`, displayName: row.displayName, avatarUrl: row.avatarUrl, mediaUrl: row.mediaUrl, mediaType: row.mediaType, visibility: row.visibility, createdAt: row.createdAt, expiresAt: row.expiresAt }));
    return new Response(superjson.stringify({ stories } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "دریافت استوری‌ها انجام نشد." }), { status: 401, headers: { "Content-Type": "application/json" } }); }
}