import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, OutputType } from "./post-likes_POST.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const post = await db.selectFrom("posts").select(["id", "userId", "visibility", "archivedAt"]).where("id", "=", input.postId).executeTakeFirst();
    if (!post || post.archivedAt || post.visibility !== "public") {
      return new Response(superjson.stringify({ error: "این پست در دسترس نیست." }), { status: 404, headers: { "Content-Type": "application/json" } });
    }
    const blocked = await db.selectFrom("userBlocks").select("blockerId").where("blockerId", "=", post.userId).where("blockedId", "=", user.id).executeTakeFirst();
    if (blocked) return new Response(superjson.stringify({ error: "امکان پسندیدن این پست وجود ندارد." }), { status: 403, headers: { "Content-Type": "application/json" } });
    if (input.liked) {
      const alreadyLiked = await db.selectFrom("postLikes").select("userId").where("postId", "=", input.postId).where("userId", "=", user.id).executeTakeFirst();
      await db.insertInto("postLikes").values({ postId: input.postId, userId: user.id }).onConflict(oc => oc.doNothing()).execute();
      if (!alreadyLiked && post.userId !== user.id) await db.insertInto("notifications").values({ recipientId: post.userId, actorId: user.id, type: "like", postId: post.id }).execute();
    } else {
      await db.deleteFrom("postLikes").where("postId", "=", input.postId).where("userId", "=", user.id).execute();
    }
    const [count, mine] = await Promise.all([
      db.selectFrom("postLikes").select(db.fn.countAll<number>().as("count")).where("postId", "=", input.postId).executeTakeFirstOrThrow(),
      db.selectFrom("postLikes").select("userId").where("postId", "=", input.postId).where("userId", "=", user.id).executeTakeFirst(),
    ]);
    return new Response(superjson.stringify({ success: true, likeCount: Number(count.count), likedByMe: !!mine } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ثبت پسند انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}