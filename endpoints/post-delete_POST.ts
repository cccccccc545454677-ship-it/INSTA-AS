import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, OutputType } from "./post-delete_POST.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const post = await db.selectFrom("posts").select(["id", "userId"]).where("id", "=", input.postId).executeTakeFirst();
    if (!post || post.userId !== user.id) {
      return new Response(superjson.stringify({ error: "پست پیدا نشد یا متعلق به حساب شما نیست." }), { status: 404, headers: { "Content-Type": "application/json" } });
    }
    await db.transaction().execute(async trx => {
      await trx.deleteFrom("postLikes").where("postId", "=", input.postId).execute();
      await trx.deleteFrom("postComments").where("postId", "=", input.postId).execute();
      await trx.deleteFrom("postBookmarks").where("postId", "=", input.postId).execute();
      await trx.updateTable("notifications").set({ postId: null }).where("postId", "=", input.postId).execute();
      await trx.updateTable("userReports").set({ postId: null }).where("postId", "=", input.postId).execute();
      await trx.deleteFrom("posts").where("id", "=", input.postId).where("userId", "=", user.id).execute();
    });
    return new Response(superjson.stringify({ success: true } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "حذف پست انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}
