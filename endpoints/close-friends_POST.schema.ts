import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ friendId: z.number().int().positive(), add: z.boolean() });
export type InputType = z.infer<typeof schema>;
export type OutputType = { success: true; added: boolean };
export const updateCloseFriend = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/close-friends", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};