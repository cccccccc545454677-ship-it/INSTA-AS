import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ postId: z.string().min(1).max(30).regex(/^\\d+$/) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { success: true };
export const deletePost = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/post-delete", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};
