import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, type OutputType } from "./admin-user-delete_POST.schema";

export async function handle(request: Request) {
  try {
    const { user: admin } = await getServerUserSession(request);
    if (admin.role !== "admin") throw new Error("فقط مدیر اصلی اجازه حذف حساب را دارد.");
    const input = schema.parse(superjson.parse(await request.text()));
    if (input.userId === admin.id) throw new Error("مدیر اصلی نمی‌تواند حساب خودش را از این بخش حذف کند.");
    await db.transaction().execute(async trx => {
      // Re-check the target inside the same transaction before deleting any data.
      // This prevents a stale role check from deleting data if the account changed meanwhile.
      const target = await trx.selectFrom("users").select(["id", "role"]).where("id", "=", input.userId).executeTakeFirst();
      if (!target) throw new Error("کاربر پیدا نشد یا قبلاً حذف شده است.");
      if (target.role !== "user") throw new Error("حذف حساب مدیر از این بخش مجاز نیست.");
      const ownedPosts = await trx.selectFrom("posts").select("id").where("userId", "=", input.userId).execute();
      const postIds = ownedPosts.map(post => post.id);
      if (postIds.length) {
        await trx.updateTable("notifications").set({ postId: null }).where("postId", "in", postIds).execute();
        await trx.updateTable("userReports").set({ postId: null }).where("postId", "in", postIds).execute();
        await trx.deleteFrom("postLikes").where("postId", "in", postIds).execute();
        await trx.deleteFrom("postComments").where("postId", "in", postIds).execute();
        await trx.deleteFrom("postBookmarks").where("postId", "in", postIds).execute();
        await trx.deleteFrom("posts").where("userId", "=", input.userId).execute();
      }
      await trx.deleteFrom("postLikes").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("postComments").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("postBookmarks").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("stories").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("postDrafts").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("messages").where(eb => eb.or([eb("senderId", "=", String(input.userId)), eb("receiverId", "=", String(input.userId))])).execute();
      await trx.deleteFrom("notifications").where(eb => eb.or([eb("recipientId", "=", input.userId), eb("actorId", "=", input.userId)])).execute();
      await trx.updateTable("userReports").set({ reportedUserId: null }).where("reportedUserId", "=", input.userId).execute();
      await trx.deleteFrom("userReports").where("reporterId", "=", input.userId).execute();
      await trx.deleteFrom("follows").where(eb => eb.or([eb("followerId", "=", input.userId), eb("followingId", "=", input.userId)])).execute();
      await trx.deleteFrom("closeFriends").where(eb => eb.or([eb("ownerId", "=", input.userId), eb("friendId", "=", input.userId)])).execute();
      await trx.deleteFrom("userBlocks").where(eb => eb.or([eb("blockerId", "=", input.userId), eb("blockedId", "=", input.userId)])).execute();
      await trx.deleteFrom("profiles").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("oauthAccounts").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("userPasswords").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("passwordResetCodes").where("userId", "=", input.userId).execute();
      await trx.deleteFrom("sessions").where("userId", "=", input.userId).execute();
      const deleted = await trx.deleteFrom("users").where(eb => eb.and([eb("id", "=", input.userId), eb("role", "=", "user")])).returning("id").executeTakeFirst();
      if (!deleted) throw new Error("حساب کاربر حذف نشد؛ عملیات لغو شد.");
    });
    return new Response(superjson.stringify({ success: true, deletedUserId: input.userId } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "حذف حساب انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}

