import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, type OutputType } from "./admin-post-delete_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") return new Response(superjson.stringify({ error: "فقط مدیر اصلی اجازه حذف پست را دارد." }), { status: 403 });
    const input = schema.parse(superjson.parse(await request.text()));
    const post = await db.selectFrom("posts").select("id").where("id", "=", input.postId).executeTakeFirst();
    if (!post) return new Response(superjson.stringify({ error: "پست پیدا نشد یا قبلاً حذف شده است." }), { status: 404 });
    await db.transaction().execute(async trx => {
      await trx.deleteFrom("postLikes").where("postId", "=", input.postId).execute();
      await trx.deleteFrom("postComments").where("postId", "=", input.postId).execute();
      await trx.deleteFrom("postBookmarks").where("postId", "=", input.postId).execute();
      await trx.updateTable("notifications").set({ postId: null }).where("postId", "=", input.postId).execute();
      await trx.updateTable("userReports").set({ postId: null }).where("postId", "=", input.postId).execute();
      await trx.deleteFrom("posts").where("id", "=", input.postId).execute();
    });
    return new Response(superjson.stringify({ success: true } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "حذف پست انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

