import superjson from "superjson";
export type AdminReport = { id: string; reason: string; details: string; status: string; createdAt: Date; reporterName: string; reportedUserName: string | null; postId: string | null };
export type OutputType = { reports: AdminReport[] };
export const getAdminReports = async (): Promise<OutputType> => {
  const response = await fetch("/_api/admin-reports");
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};

