import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const rows = await db.selectFrom("posts as p").innerJoin("users as u", "u.id", "p.userId").leftJoin("profiles as pr", "pr.userId", "u.id")
      .select(["p.id", "p.userId", "p.caption", "p.mediaUrl", "p.mediaType", "p.createdAt", "u.displayName", "pr.isPrivate"])
      .where("p.archivedAt", "is", null).where("p.visibility", "=", "public")
      .orderBy("p.createdAt", "desc").limit(100).execute();
    const ownerIds = [...new Set(rows.map(row => row.userId))];
    const [blocked, blockedBy, follows] = await Promise.all([
      db.selectFrom("userBlocks").select("blockedId").where("blockerId", "=", user.id).execute(),
      db.selectFrom("userBlocks").select("blockerId").where("blockedId", "=", user.id).execute(),
      ownerIds.length ? db.selectFrom("follows").select("followingId").where("followerId", "=", user.id).where("followingId", "in", ownerIds).execute() : Promise.resolve([]),
    ]);
    const excludedIds = new Set([...blocked.map(x => x.blockedId), ...blockedBy.map(x => x.blockerId)]);
    const followingIds = new Set(follows.map(x => x.followingId));
    // Private-account posts are visible only to the owner and their followers.
    const visibleRows = rows.filter(row => !excludedIds.has(row.userId) && (!row.isPrivate || row.userId === user.id || followingIds.has(row.userId)));
    const ids = visibleRows.map(row => row.id);
    const likes = ids.length ? await db.selectFrom("postLikes").select(["postId", "userId"]).where("postId", "in", ids).execute() : [];
    const result = visibleRows.map(row => {
      const postLikes = likes.filter(like => String(like.postId) === String(row.id));
      return { id:String(row.id), caption:row.caption, mediaUrl:row.mediaUrl, mediaType:row.mediaType, createdAt:row.createdAt, user:`user${row.userId}`, displayName:row.displayName, likeCount:postLikes.length, likedByMe:postLikes.some(like => like.userId === user.id), isMine:row.userId === user.id };
    });
    return new Response(superjson.stringify({posts:result}), {headers:{"Content-Type":"application/json"}});
  } catch (error) {
    const message = error instanceof Error ? error.message : "دریافت پست‌ها انجام نشد.";
    return new Response(superjson.stringify({error:message}), {status:400,headers:{"Content-Type":"application/json"}});
  }
}