import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ caption: z.string().max(2000), storageFilename: z.string().max(500).optional(), mediaType: z.enum(["image", "video"]).optional() });
export type InputType = z.infer<typeof schema>;
export type OutputType = { id: string; caption: string; updatedAt: Date; mediaUrl: string | null; mediaType: "image" | "video" | null };
export const postDrafts = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const input = schema.parse(body);
  const response = await fetch("/_api/drafts", { method: "POST", body: superjson.stringify(input), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};