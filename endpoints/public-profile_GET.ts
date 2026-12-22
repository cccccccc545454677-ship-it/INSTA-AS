import superjson from "superjson";
import { z } from "zod";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
export async function handle(request:Request) {
  try {
    const { user: viewer } = await getServerUserSession(request);
    const userId = z.coerce.number().int().positive().parse(new URL(request.url).searchParams.get("userId"));
    const row = await db.selectFrom("users").leftJoin("profiles", "profiles.userId", "users.id").select(["users.id as userId", "users.displayName", "users.avatarUrl", "profiles.username", "profiles.bio", "profiles.isPrivate"]).where("users.id", "=", userId).executeTakeFirst();
    if (!row) return new Response(superjson.stringify({error:"این پروفایل پیدا نشد."}), {status:404,headers:{"Content-Type":"application/json"}});
    const blocked = await db.selectFrom("userBlocks").select("blockerId").where(eb => eb.or([eb.and([eb("blockerId","=",userId),eb("blockedId","=",viewer.id)]),eb.and([eb("blockerId","=",viewer.id),eb("blockedId","=",userId)])])).executeTakeFirst();
    if (blocked) return new Response(superjson.stringify({error:"این پروفایل در دسترس نیست."}), {status:403,headers:{"Content-Type":"application/json"}});
    if (row.isPrivate && viewer.id !== userId) {
      const follows = await db.selectFrom("follows").select("followerId").where("followerId","=",viewer.id).where("followingId","=",userId).executeTakeFirst();
      if (!follows) return new Response(superjson.stringify({error:"این حساب خصوصی است."}), {status:403,headers:{"Content-Type":"application/json"}});
    }
    const count = await db.selectFrom("posts").select(eb=>eb.fn.countAll<number>().as("total")).where("userId","=",userId).where("archivedAt","is",null).executeTakeFirst();
    return new Response(superjson.stringify({profile:{userId:row.userId,displayName:row.displayName,username:row.username||`user${row.userId}`,bio:row.bio||"",avatarUrl:row.avatarUrl,postCount:Number(count?.total||0),isPrivate:Boolean(row.isPrivate)}}), {headers:{"Content-Type":"application/json"}});
  } catch(error) {
    const message=error instanceof Error?error.message:"دریافت پروفایل انجام نشد.";
    return new Response(superjson.stringify({error:message}), {status:401,headers:{"Content-Type":"application/json"}});
  }
}