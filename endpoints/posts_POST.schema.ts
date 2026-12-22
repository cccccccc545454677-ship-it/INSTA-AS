import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  storageFilename: z.string().min(1).max(500),
  caption: z.string().max(2000).default(""),
  mediaType: z.enum(["image", "video"]),
  visibility: z.enum(["public", "close_friends"]).default("public"),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { id: string; caption: string; mediaUrl: string; mediaType: string; createdAt: Date };
export const publishPost = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/posts", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};