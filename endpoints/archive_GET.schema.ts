import superjson from "superjson";
export type OutputType = { posts: Array<{ id: string; caption: string; mediaUrl: string; mediaType: string; archivedAt: Date | null; createdAt: Date }> };
export const getArchivedPosts = async (init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/archive", { method: "GET", ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};