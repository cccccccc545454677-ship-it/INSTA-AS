import { z } from "zod";
import superjson from "superjson";
export const schema=z.object({followingId:z.number().int().positive(),follow:z.boolean()});
export type InputType=z.infer<typeof schema>;
export const updateFollow=async(body:InputType):Promise<{following:boolean}>=>{
 const response=await fetch("/_api/follow",{method:"POST",body:superjson.stringify(schema.parse(body)),headers:{"Content-Type":"application/json"}});
 if(!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
 return superjson.parse<{following:boolean}>(await response.text());
};