import superjson from "superjson";
export type OutputType = { friends: Array<{ userId: number; username: string; displayName: string }>; candidates: Array<{ userId: number; username: string; displayName: string }> };
export const getCloseFriends = async (init?: RequestInit): Promise<OutputType> => {
  const response = await fetch("/_api/close-friends", { method: "GET", ...init, headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};

