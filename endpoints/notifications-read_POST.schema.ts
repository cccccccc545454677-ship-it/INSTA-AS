import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ id: z.string().optional() });
export type InputType = z.infer<typeof schema>;
export const markNotificationsRead = async (body: InputType = {}): Promise<{ success: true }> => {
  const response = await fetch("/_api/notifications-read", { method: "POST", body: superjson.stringify(schema.parse(body)), headers: { "Content-Type": "application/json" } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<{success:true}>(await response.text());
};
