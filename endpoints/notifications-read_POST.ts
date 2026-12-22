import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema } from "./notifications-read_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    let query = db.updateTable("notifications").set({ readAt: new Date() }).where("recipientId", "=", user.id).where("readAt", "is", null);
    if (input.id) query = query.where("id", "=", input.id) as typeof query;
    await query.execute();
    return new Response(superjson.stringify({ success: true }), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "به‌روزرسانی اعلان انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } }); }
}
