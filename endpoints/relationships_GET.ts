import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
export async function handle(request:Request) {
 try {
  const {user}=await getServerUserSession(request);
  const [followerRows,followingRows,blocked,blockedBy]=await Promise.all([
   db.selectFrom("follows as f").innerJoin("users as u","u.id","f.followerId").leftJoin("profiles as p","p.userId","u.id").select(["u.id as userId","u.displayName","u.avatarUrl","u.email","p.username"]).where("f.followingId","=",user.id).orderBy("f.createdAt","desc").limit(300).execute(),
   db.selectFrom("follows as f").innerJoin("users as u","u.id","f.followingId").leftJoin("profiles as p","p.userId","u.id").select(["u.id as userId","u.displayName","u.avatarUrl","u.email","p.username"]).where("f.followerId","=",user.id).orderBy("f.createdAt","desc").limit(300).execute(),
   db.selectFrom("userBlocks").select("blockedId").where("blockerId","=",user.id).execute(),
   db.selectFrom("userBlocks").select("blockerId").where("blockedId","=",user.id).execute()
  ]);
  const excluded=new Set([...blocked.map(x=>x.blockedId),...blockedBy.map(x=>x.blockerId)]);
  const followingIds=new Set(followingRows.map(x=>x.userId));
  const map=(rows:typeof followerRows)=>rows.filter(row=>!excluded.has(row.userId)).map(row=>({userId:row.userId,username:row.username||`user${row.userId}`,displayName:row.displayName,avatarUrl:row.avatarUrl,following:followingIds.has(row.userId)}));
  const followers=map(followerRows), following=map(followingRows);
  return new Response(superjson.stringify({followers,following,followerCount:followers.length,followingCount:following.length}),{headers:{"Content-Type":"application/json"}});
 } catch(error) { return new Response(superjson.stringify({error:error instanceof Error?error.message:"دریافت فهرست دنبال‌کنندگان انجام نشد."}),{status:400,headers:{"Content-Type":"application/json"}}); }
}