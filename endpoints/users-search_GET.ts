import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
export async function handle(request:Request) {
  try {
    const {user}=await getServerUserSession(request);
    const q=(new URL(request.url).searchParams.get("q")||"").trim().slice(0,80);
    let query=db.selectFrom("users as u").leftJoin("profiles as p","p.userId","u.id").select(["u.id as userId","u.displayName","u.avatarUrl","u.email","p.username"]).where("u.id","!=",user.id).orderBy("u.id","desc").limit(40);
    if(q) query=query.where(eb=>eb.or([eb("p.username","ilike",`%${q}%`),eb("u.displayName","ilike",`%${q}%`),eb("u.email","ilike",`%${q}%`)]));
    const rows=await query.execute();
    const blocked=await db.selectFrom("userBlocks").select("blockedId").where("blockerId","=",user.id).execute();
    const blockedBy=await db.selectFrom("userBlocks").select("blockerId").where("blockedId","=",user.id).execute();
    const excluded=new Set([...blocked.map(x=>x.blockedId),...blockedBy.map(x=>x.blockerId)]);
    const follows=await db.selectFrom("follows").select("followingId").where("followerId","=",user.id).execute();
    const following=new Set(follows.map(x=>x.followingId));
    const users=rows.filter(row=>!excluded.has(row.userId)).map(row=>({userId:row.userId,username:row.username||`user${row.userId}`,displayName:row.displayName,avatarUrl:row.avatarUrl,following:following.has(row.userId)}));
    return new Response(superjson.stringify({users}),{headers:{"Content-Type":"application/json"}});
  } catch(error) { return new Response(superjson.stringify({error:error instanceof Error?error.message:"جست‌وجوی کاربران انجام نشد."}),{status:400,headers:{"Content-Type":"application/json"}}); }
}