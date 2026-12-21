import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import type { OutputType } from "./admin-reports_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ error: "دسترسی فقط برای مدیر اصلی مجاز است." }), { status: 403 });
    const rows = await db.selectFrom("userReports as r")
      .innerJoin("users as reporter", "reporter.id", "r.reporterId")
      .leftJoin("users as target", "target.id", "r.reportedUserId")
      .select(["r.id", "r.reason", "r.details", "r.status", "r.createdAt", "reporter.displayName as reporterName", "target.displayName as reportedUserName", "r.postId"])
      .orderBy("r.createdAt", "desc").limit(100).execute();
    const reports = rows.map(row => ({ id: String(row.id), reason: row.reason, details: row.details, status: row.status, createdAt: row.createdAt, reporterName: row.reporterName, reportedUserName: row.reportedUserName, postId: row.postId === null ? null : String(row.postId) }));
    return new Response(superjson.stringify({ reports } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "دریافت گزارش‌ها انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

