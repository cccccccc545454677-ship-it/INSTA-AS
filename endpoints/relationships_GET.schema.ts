import superjson from "superjson";
export type RelationshipUser = { userId:number; username:string; displayName:string; avatarUrl:string|null; following:boolean };
export type OutputType = { followers:RelationshipUser[]; following:RelationshipUser[]; followerCount:number; followingCount:number };
export const getRelationships = async ():Promise<OutputType> => {
 const response=await fetch("/_api/relationships");
 if(!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
 return superjson.parse<OutputType>(await response.text());
};