import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, OutputType } from "./archive_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const result = await db.updateTable("posts").set({ archivedAt: input.archived ? new Date() : null, updatedAt: new Date() }).where("id", "=", input.postId).where("userId", "=", user.id).executeTakeFirst();
    if (Number(result.numUpdatedRows) === 0) return new Response(superjson.stringify({ error: "پست پیدا نشد یا متعلق به حساب شما نیست." }), { status: 404, headers: { "Content-Type": "application/json" } });
    return new Response(superjson.stringify({ success: true } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "تغییر آرشیو انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

