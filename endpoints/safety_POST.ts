import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, OutputType } from "./safety_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.userId === user.id) return new Response(superjson.stringify({ error: "نمی‌توانی روی حساب خودت این عملیات را انجام دهی." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const target = await db.selectFrom("users").select("id").where("id", "=", input.userId).executeTakeFirst();
    if (!target) return new Response(superjson.stringify({ error: "کاربر پیدا نشد." }), { status: 404, headers: { "Content-Type": "application/json" } });
    if (input.action === "block") {
      await db.insertInto("userBlocks").values({ blockerId: user.id, blockedId: input.userId }).onConflict(oc => oc.columns(["blockerId", "blockedId"]).doNothing()).execute();
    } else if (input.action === "unblock") {
      await db.deleteFrom("userBlocks").where("blockerId", "=", user.id).where("blockedId", "=", input.userId).execute();
    } else {
      await db.insertInto("userReports").values({ reporterId: user.id, reportedUserId: input.userId, postId: null, reason: input.reason, details: input.details || "", status: "pending" }).execute();
    }
    return new Response(superjson.stringify({ success: true, action: input.action } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "عملیات امنیتی انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}