import { z } from "zod";
import superjson from "superjson";
export const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("block"), userId: z.number().int().positive() }),
  z.object({ action: z.literal("unblock"), userId: z.number().int().positive() }),
  z.object({ action: z.literal("report"), userId: z.number().int().positive(), reason: z.string().min(3).max(120), details: z.string().max(2000).optional() }),
]);
export type InputType = z.infer<typeof schema>;
export type OutputType = { success: true; action: InputType["action"] };
export const updateSafety = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/safety", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};