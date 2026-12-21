import superjson from "superjson";
import { z } from "zod";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
const schema = z.object({ postId: z.string().min(1) });
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const { postId } = schema.parse({ postId: new URL(request.url).searchParams.get("postId") });
    const post = await db.selectFrom("posts").select(["id", "userId", "visibility", "archivedAt"]).where("id", "=", postId).executeTakeFirst();
    if (!post || post.archivedAt || post.visibility !== "public") return new Response(superjson.stringify({ error: "پست پیدا نشد." }), { status: 404 });
    const blocks = await db.selectFrom("userBlocks").select("blockerId").where("blockerId", "=", post.userId).where("blockedId", "=", user.id).executeTakeFirst();
    if (blocks) return new Response(superjson.stringify({ error: "دسترسی به این پست ممکن نیست." }), { status: 403 });
    const rows = await db.selectFrom("postComments as c").innerJoin("users as u", "u.id", "c.userId").select(["c.id", "c.body", "c.createdAt", "u.id as userId", "u.email", "u.displayName"]).where("c.postId", "=", postId).orderBy("c.createdAt", "asc").limit(200).execute();
    return new Response(superjson.stringify({ comments: rows.map(row => ({ id: String(row.id), body: row.body, createdAt: row.createdAt, username: `user${row.userId}`, displayName: row.displayName })) }), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "خطا" }), { status: 400, headers: { "Content-Type": "application/json" } }); }
}

