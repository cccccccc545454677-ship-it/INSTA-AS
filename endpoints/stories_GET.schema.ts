import superjson from "superjson";
export type StoryItem = { id: string; userId: number; username: string; displayName: string; avatarUrl: string | null; mediaUrl: string; mediaType: string; visibility: string; createdAt: Date; expiresAt: Date };
export type OutputType = { stories: StoryItem[] };
export const getStories = async (init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/stories", { ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};