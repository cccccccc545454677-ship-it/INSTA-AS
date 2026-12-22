import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({});
export type OutputType = { posts: Array<{id:string;caption:string;mediaUrl:string;mediaType:string;createdAt:Date;user:string;displayName:string;likeCount:number;likedByMe:boolean;isMine:boolean}> };
export const getFeed = async (init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/posts", { method:"GET", ...init });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};