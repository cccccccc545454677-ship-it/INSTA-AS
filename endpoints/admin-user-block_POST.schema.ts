import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ userId: z.number().int().positive(), blocked: z.boolean() });
export type InputType = z.infer<typeof schema>;
export type OutputType = { success: true; blocked: boolean };
export const setAdminUserBlock = async (body: InputType): Promise<OutputType> => {
  const response = await fetch("/_api/admin-user-block", { method: "POST", body: superjson.stringify(schema.parse(body)), headers: { "Content-Type": "application/json" } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};

