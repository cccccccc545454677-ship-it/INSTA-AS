import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema } from "./messages_POST.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.receiverId === user.id) return new Response(superjson.stringify({ error: "نمی‌توانی به خودت پیام بدهی." }), { status: 400, headers: { "Content-Type": "application/json" } });
    const receiver = await db.selectFrom("users").select("id").where("id", "=", input.receiverId).executeTakeFirst();
    if (!receiver) return new Response(superjson.stringify({ error: "کاربر پیدا نشد." }), { status: 404, headers: { "Content-Type": "application/json" } });
    const blocked = await db.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([eb.and([eb("blockerId", "=", user.id), eb("blockedId", "=", input.receiverId)]), eb.and([eb("blockerId", "=", input.receiverId), eb("blockedId", "=", user.id)])])).executeTakeFirst();
    if (blocked) return new Response(superjson.stringify({ error: "به دلیل تنظیمات مسدودسازی، ارسال پیام ممکن نیست." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const row = await db.insertInto("messages").values({ senderId: user.id, receiverId: input.receiverId, body: input.body }).returning(["id", "senderId", "receiverId", "body", "createdAt", "readAt"]).executeTakeFirstOrThrow();
    return new Response(superjson.stringify({ message: { ...row, id: String(row.id), senderId: Number(row.senderId), receiverId: Number(row.receiverId) } }), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "ارسال پیام انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } }); }
}
