import superjson from "superjson";
export type AdminStats = { totalUsers: number; totalPosts: number; activeUsers30d: number; pendingReports: number };
export type OutputType = { stats: AdminStats };
export const getAdminStats = async (): Promise<OutputType> => {
  const response = await fetch("/_api/admin-stats");
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};