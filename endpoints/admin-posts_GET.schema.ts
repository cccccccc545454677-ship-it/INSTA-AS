import superjson from "superjson";
export type AdminPost = { id: string; caption: string; mediaUrl: string; mediaType: string; createdAt: Date; ownerName: string; ownerEmail: string };
export type OutputType = { posts: AdminPost[] };
export const getAdminPosts = async (): Promise<OutputType> => {
  const response = await fetch("/_api/admin-posts");
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};

