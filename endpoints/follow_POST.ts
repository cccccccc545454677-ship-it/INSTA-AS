import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema } from "./follow_POST.schema";
export async function handle(request:Request) {
 try {
  const {user}=await getServerUserSession(request);
  const input=schema.parse(superjson.parse(await request.text()));
  if(input.followingId===user.id) throw new Error("نمی‌توانی خودت را دنبال کنی.");
  const target=await db.selectFrom("users").select("id").where("id","=",input.followingId).executeTakeFirst();
  if(!target) throw new Error("این کاربر پیدا نشد.");
  const blocked=await db.selectFrom("userBlocks").select("blockerId").where(eb=>eb.or([eb.and([eb("blockerId","=",user.id),eb("blockedId","=",input.followingId)]),eb.and([eb("blockerId","=",input.followingId),eb("blockedId","=",user.id)])])).executeTakeFirst();
  if(blocked) throw new Error("امکان دنبال‌کردن این کاربر وجود ندارد.");
  const existing=await db.selectFrom("follows").select("followerId").where("followerId","=",user.id).where("followingId","=",input.followingId).executeTakeFirst();
  if(input.follow) {
   await db.insertInto("follows").values({followerId:user.id,followingId:input.followingId}).onConflict(oc=>oc.doNothing()).execute();
   if(!existing) await db.insertInto("notifications").values({recipientId:input.followingId,actorId:user.id,type:"follow",postId:null}).execute();
  } else if(existing) await db.deleteFrom("follows").where("followerId","=",user.id).where("followingId","=",input.followingId).execute();
  return new Response(superjson.stringify({following:input.follow}),{headers:{"Content-Type":"application/json"}});
 } catch(error) { return new Response(superjson.stringify({error:error instanceof Error?error.message:"تغییر دنبال‌کردن انجام نشد."}),{status:400,headers:{"Content-Type":"application/json"}}); }
}

