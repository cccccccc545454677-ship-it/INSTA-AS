import superjson from "superjson";
export type OutputType = { drafts: Array<{ id: string; caption: string; updatedAt: Date; mediaUrl: string | null; storageFilename: string | null; mediaType: "image" | "video" | null }> };
export const getDrafts = async (init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/drafts", { method: "GET", ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};

