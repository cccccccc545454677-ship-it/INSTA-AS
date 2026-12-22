import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ receiverId: z.number().int().positive(), body: z.string().trim().min(1).max(4000) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { message: { id: string; senderId: number; receiverId: number; body: string; createdAt: Date; readAt: Date | null } };
export const sendMessage = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/messages", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) { const result = superjson.parse<{error:string}>(await response.text()); throw new Error(result.error); }
  return superjson.parse<OutputType>(await response.text());
};
