import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { clearServerSession } from "../helpers/getSetServerSession";
import { schema, OutputType } from "./account-delete_POST.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    schema.parse(superjson.parse(await request.text()));
    await db.transaction().execute(async trx => {
      const ownedPosts = await trx.selectFrom("posts").select("id").where("userId", "=", user.id).execute();
      const postIds = ownedPosts.map(post => post.id);
      await trx.deleteFrom("postLikes").where("userId", "=", user.id).execute();
      await trx.deleteFrom("postComments").where("userId", "=", user.id).execute();
      await trx.deleteFrom("postBookmarks").where("userId", "=", user.id).execute();
      if (postIds.length) {
        await trx.updateTable("notifications").set({ postId: null }).where("postId", "in", postIds).execute();
        await trx.updateTable("userReports").set({ postId: null }).where("postId", "in", postIds).execute();
        await trx.deleteFrom("postLikes").where("postId", "in", postIds).execute();
        await trx.deleteFrom("postComments").where("postId", "in", postIds).execute();
        await trx.deleteFrom("postBookmarks").where("postId", "in", postIds).execute();
        await trx.deleteFrom("posts").where("userId", "=", user.id).execute();
      }
      await trx.deleteFrom("stories").where("userId", "=", user.id).execute();
      await trx.deleteFrom("postDrafts").where("userId", "=", user.id).execute();
      await trx.deleteFrom("messages").where(eb => eb.or([eb("senderId", "=", String(user.id)), eb("receiverId", "=", String(user.id))])).execute();
      await trx.deleteFrom("notifications").where(eb => eb.or([eb("recipientId", "=", user.id), eb("actorId", "=", user.id)])).execute();
      await trx.deleteFrom("userReports").where(eb => eb.or([eb("reporterId", "=", user.id), eb("reportedUserId", "=", user.id)])).execute();
      await trx.deleteFrom("follows").where(eb => eb.or([eb("followerId", "=", user.id), eb("followingId", "=", user.id)])).execute();
      await trx.deleteFrom("closeFriends").where(eb => eb.or([eb("ownerId", "=", user.id), eb("friendId", "=", user.id)])).execute();
      await trx.deleteFrom("userBlocks").where(eb => eb.or([eb("blockerId", "=", user.id), eb("blockedId", "=", user.id)])).execute();
      await trx.deleteFrom("profiles").where("userId", "=", user.id).execute();
      await trx.deleteFrom("oauthAccounts").where("userId", "=", user.id).execute();
      await trx.deleteFrom("userPasswords").where("userId", "=", user.id).execute();
      await trx.deleteFrom("passwordResetCodes").where("userId", "=", user.id).execute();
      await trx.deleteFrom("sessions").where("userId", "=", user.id).execute();
      await trx.deleteFrom("users").where("id", "=", user.id).execute();
    });
    const response = new Response(superjson.stringify({ success: true } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
    clearServerSession(response);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "حذف حساب انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

