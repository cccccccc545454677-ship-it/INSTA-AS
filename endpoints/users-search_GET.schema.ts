import superjson from "superjson";
export type SearchUser = { userId:number; username:string; displayName:string; avatarUrl:string|null; following:boolean };
export type OutputType = { users:SearchUser[] };
export const searchUsers = async (q:string):Promise<OutputType> => {
  const response=await fetch(`/_api/users-search?q=${encodeURIComponent(q)}`);
  if(!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};