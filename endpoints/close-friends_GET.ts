import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { OutputType } from "./close-friends_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const rows = await db.selectFrom("closeFriends").innerJoin("users", "users.id", "closeFriends.friendId").leftJoin("profiles", "profiles.userId", "users.id").select(["users.id as userId", "users.displayName", "profiles.username"]).where("closeFriends.ownerId", "=", user.id).orderBy("users.displayName").execute();
    const friends = rows.map(row => ({ userId: row.userId, displayName: row.displayName, username: row.username || row.displayName }));
    const users = await db.selectFrom("users").leftJoin("profiles", "profiles.userId", "users.id").select(["users.id as userId", "users.displayName", "profiles.username"]).where("users.id", "!=", user.id).orderBy("users.displayName").limit(100).execute();
    const candidates = users.map(row => ({ userId: row.userId, displayName: row.displayName, username: row.username || row.displayName }));
    return new Response(superjson.stringify({ friends, candidates } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "دریافت دوستان نزدیک انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}

