import superjson from "superjson";
export type OutputType = { profile: { userId:number; username:string; displayName:string; bio:string; avatarUrl:string|null; postCount:number; isPrivate:boolean } };
export const getPublicProfile = async (userId:number, init?:RequestInit):Promise<OutputType> => {
  const response = await fetch(`/_api/public-profile?userId=${encodeURIComponent(userId)}`, { method:"GET", ...init, headers:{"Content-Type":"application/json", ...(init?.headers??{})} });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};