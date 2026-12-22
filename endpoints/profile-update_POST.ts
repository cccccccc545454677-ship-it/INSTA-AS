import superjson from "superjson";
import { getUrl } from "@floot/storage";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema } from "./profile-update_POST.schema";
export async function handle(request:Request) {
  try {
    const {user}=await getServerUserSession(request);
    const input=schema.parse(superjson.parse(await request.text()));
    let avatarUrl:string|null|undefined;
    if(input.storageFilename) {
      if(!input.storageFilename.startsWith(`posts/${user.id}/`)) return new Response(superjson.stringify({error:"فایل انتخاب‌شده متعلق به حساب شما نیست."}),{status:403});
      const stored=await getUrl({visibility:"public",filename:input.storageFilename});
      if(!stored.ok) return new Response(superjson.stringify({error:stored.error.message}),{status:400});
      avatarUrl=stored.url;
    }
    await db.transaction().execute(async trx=>{
      const values: {displayName:string;updatedAt:Date;avatarUrl?:string|null}={displayName:input.displayName,updatedAt:new Date()};
      if(avatarUrl!==undefined) values.avatarUrl=avatarUrl;
      await trx.updateTable("users").set(values).where("id","=",user.id).execute();
      const profileValues: {bio:string;updatedAt:Date;avatarUrl?:string|null;isPrivate?:boolean}={bio:input.bio,updatedAt:new Date()};
      if(avatarUrl!==undefined) profileValues.avatarUrl=avatarUrl;
      if(input.isPrivate!==undefined) profileValues.isPrivate=input.isPrivate;
      const existing=await trx.selectFrom("profiles").select("userId").where("userId","=",user.id).executeTakeFirst();
      if(existing) await trx.updateTable("profiles").set(profileValues).where("userId","=",user.id).execute();
      else await trx.insertInto("profiles").values({userId:user.id,bio:input.bio,avatarUrl:avatarUrl??null,username:null,website:null,isPrivate:input.isPrivate??false,createdAt:new Date(),updatedAt:new Date()}).execute();
    });
    const row=await db.selectFrom("users").leftJoin("profiles","profiles.userId","users.id").select(["users.displayName","users.avatarUrl","profiles.bio","profiles.isPrivate"]).where("users.id","=",user.id).executeTakeFirstOrThrow();
    return new Response(superjson.stringify({displayName:row.displayName,bio:row.bio||"",avatarUrl:row.avatarUrl,isPrivate:row.isPrivate??false}),{headers:{"Content-Type":"application/json"}});
  } catch(error) {
    const message=error instanceof Error?error.message:"ذخیره پروفایل انجام نشد.";
    return new Response(superjson.stringify({error:message}),{status:400,headers:{"Content-Type":"application/json"}});
  }
}