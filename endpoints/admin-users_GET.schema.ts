import superjson from "superjson";
export type AdminUser = { id: number; email: string; displayName: string; role: "admin"|"user"; username: string|null; createdAt: Date|null; isBlocked: boolean };
export type OutputType = { users: AdminUser[] };
export const getAdminUsers = async (): Promise<OutputType> => {
  const response = await fetch("/_api/admin-users");
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};

