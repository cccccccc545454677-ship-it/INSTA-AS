import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ postId: z.string().min(1), body: z.string().trim().min(1).max(2000) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { comment: { id: string; body: string; createdAt: Date; username: string; displayName: string } };
export const createComment = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/comments", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) { const result = superjson.parse<{error:string}>(await response.text()); throw new Error(result.error); }
  return superjson.parse<OutputType>(await response.text());
};