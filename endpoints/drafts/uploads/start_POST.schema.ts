import superjson from "superjson";
import { z } from "zod";
export const schema = z.object({ name:z.string().min(1).max(255), type:z.string().min(1).max(100), size:z.number().int().positive().max(100*1024*1024) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { ok:true; storageFilename:string; presignedUrl:string; url:string; headers:Record<string,string> };
export const startDraftUpload = async (body:InputType,init?:RequestInit):Promise<OutputType>=>{
 const response=await fetch("/_api/drafts/uploads/start",{method:"POST",body:superjson.stringify(schema.parse(body)),...init,headers:{"Content-Type":"application/json",...(init?.headers??{})}});
 if(!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
 return superjson.parse<OutputType>(await response.text());
};

