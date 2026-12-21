import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema } from "./comments_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const post = await db.selectFrom("posts").select(["id", "userId", "visibility", "archivedAt"]).where("id", "=", input.postId).executeTakeFirst();
    if (!post || post.archivedAt || post.visibility !== "public") return new Response(superjson.stringify({ error: "این پست در دسترس نیست." }), { status: 404, headers: { "Content-Type": "application/json" } });
    const blocked = await db.selectFrom("userBlocks").select("blockerId").where("blockerId", "=", post.userId).where("blockedId", "=", user.id).executeTakeFirst();
    if (blocked) return new Response(superjson.stringify({ error: "امکان دیدگاه‌گذاری برای این پست وجود ندارد." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const inserted = await db.insertInto("postComments").values({ postId: input.postId, userId: user.id, body: input.body }).returning(["id", "body", "createdAt"]).executeTakeFirstOrThrow();
    if (post.userId !== user.id) await db.insertInto("notifications").values({ recipientId: post.userId, actorId: user.id, type: "comment", postId: post.id }).execute();
    return new Response(superjson.stringify({ comment: { id: String(inserted.id), body: inserted.body, createdAt: inserted.createdAt, username: `user${user.id}`, displayName: user.displayName } }), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "ثبت دیدگاه انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } }); }
}

