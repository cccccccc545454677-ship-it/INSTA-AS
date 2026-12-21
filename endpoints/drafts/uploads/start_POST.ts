import superjson from "superjson";
import { upload } from "@floot/storage";
import { getServerUserSession } from "../../../helpers/getServerUserSession";
import { schema } from "./start_POST.schema";
export async function handle(request:Request){
 try{
  const {user}=await getServerUserSession(request);
  const input=schema.parse(superjson.parse(await request.text()));
  const allowed=new Set(["image/jpeg","image/png","image/webp","image/gif","image/heic","image/heif","video/mp4","video/webm","video/quicktime","video/3gpp"]);
  if(!allowed.has(input.type.toLowerCase())) return new Response(superjson.stringify({error:"فرمت فایل پشتیبانی نمی‌شود."}),{status:400});
  const safeName=input.name.replace(/[^a-zA-Z0-9._-]/g,"_").slice(-100)||"media";
  const filename=`drafts/${user.id}/${crypto.randomUUID()}-${safeName}`;
  // Keep the presigned URL create-only so a reused URL cannot replace a draft file.
  const result=await upload({visibility:"private",filename,contentType:input.type,sizeBytes:input.size,ifAbsent:true});
  if(!result.ok) return new Response(superjson.stringify({error:result.error.message}),{status:400});
  return new Response(superjson.stringify({...result,storageFilename:filename}),{headers:{"Content-Type":"application/json"}});
 }catch(error){const message=error instanceof Error?error.message:"بارگذاری پیش‌نویس آماده نشد.";return new Response(superjson.stringify({error:message}),{status:400,headers:{"Content-Type":"application/json"}});}
}

