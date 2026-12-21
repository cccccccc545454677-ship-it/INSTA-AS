import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, type OutputType } from "./admin-report-status_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ error: "دسترسی فقط برای مدیر اصلی مجاز است." }), { status: 403 });
    const input = schema.parse(superjson.parse(await request.text()));
    const result = await db.updateTable("userReports").set({ status: input.status }).where("id", "=", input.reportId).returning("id").executeTakeFirst();
    if (!result) return new Response(superjson.stringify({ error: "گزارش پیدا نشد." }), { status: 404 });
    return new Response(superjson.stringify({ success: true, reportId: String(result.id), status: input.status } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "تغییر وضعیت گزارش انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

