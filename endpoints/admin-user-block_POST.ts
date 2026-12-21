import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, type OutputType } from "./admin-user-block_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ error: "دسترسی فقط برای مدیر اصلی مجاز است." }), { status: 403 });
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.userId === user.id) return new Response(superjson.stringify({ error: "مدیر اصلی نمی‌تواند حساب خودش را مسدود کند." }), { status: 400 });
    const target = await db.selectFrom("users").select(["id", "role"]).where("id", "=", input.userId).executeTakeFirst();
    if (!target) return new Response(superjson.stringify({ error: "کاربر پیدا نشد." }), { status: 404 });
    if (target.role === "admin") return new Response(superjson.stringify({ error: "مسدودسازی حساب مدیر مجاز نیست." }), { status: 403 });
    if (input.blocked) await db.insertInto("userBlocks").values({ blockerId: user.id, blockedId: input.userId }).onConflict(oc => oc.columns(["blockerId", "blockedId"]).doNothing()).execute();
    else await db.deleteFrom("userBlocks").where("blockerId", "=", user.id).where("blockedId", "=", input.userId).execute();
    return new Response(superjson.stringify({ success: true, blocked: input.blocked } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "تغییر وضعیت مسدودسازی انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

