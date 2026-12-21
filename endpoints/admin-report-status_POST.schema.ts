import { z } from "zod";
import superjson from "superjson";
export const schema = z.object({ reportId: z.string().min(1), status: z.enum(["reviewed", "resolved"]) });
export type InputType = z.infer<typeof schema>;
export type OutputType = { success: true; reportId: string; status: string };
export const updateAdminReportStatus = async (body: InputType): Promise<OutputType> => {
  const response = await fetch("/_api/admin-report-status", { method: "POST", body: superjson.stringify(schema.parse(body)), headers: { "Content-Type": "application/json" } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};