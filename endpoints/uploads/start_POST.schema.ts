import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  name: z.string().min(1).max(180),
  type: z.string().min(1).max(120),
  size: z.number().int().positive().max(100 * 1024 * 1024),
});
export type InputType = z.infer<typeof schema>;
export type OutputType = { ok: true; presignedUrl: string; url: string; headers: Record<string, string>; storageFilename: string };
export const startPostUpload = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/uploads/start", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};