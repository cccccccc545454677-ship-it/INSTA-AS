import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ postId: z.string().min(1) });
export type CommentItem = { id: string; body: string; createdAt: Date; username: string; displayName: string };
export type OutputType = { comments: CommentItem[] };
export const getComments = async (postId: string, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch(`/_api/comments?postId=${encodeURIComponent(postId)}`, init);
  if (!response.ok) throw new Error("دریافت دیدگاه‌ها انجام نشد.");
  return superjson.parse<OutputType>(await response.text());
};

