import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, OutputType } from "./close-friends_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.friendId === user.id) return new Response(superjson.stringify({ error: "نمی‌توانی خودت را به دوستان نزدیک اضافه کنی." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const target = await db.selectFrom("users").select("id").where("id", "=", input.friendId).executeTakeFirst();
    if (!target) return new Response(superjson.stringify({ error: "این کاربر پیدا نشد." }), { status: 404, headers: { "Content-Type": "application/json" } });
    if (input.add) {
      await db.insertInto("closeFriends").values({ ownerId: user.id, friendId: input.friendId }).onConflict(oc => oc.columns(["ownerId", "friendId"]).doNothing()).execute();
    } else {
      await db.deleteFrom("closeFriends").where("ownerId", "=", user.id).where("friendId", "=", input.friendId).execute();
    }
    return new Response(superjson.stringify({ success: true, added: input.add } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "تغییر فهرست دوستان نزدیک انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

