import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ confirmation: z.literal("DELETE_MY_ACCOUNT") });
export type InputType = z.infer<typeof schema>;
export type OutputType = { success: true };
export const deleteAccount = async (body: InputType, init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/account-delete", { method: "POST", body: superjson.stringify(schema.parse(body)), ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};

