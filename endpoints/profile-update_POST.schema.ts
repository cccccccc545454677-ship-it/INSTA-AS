import superjson from "superjson";
import { z } from "zod";
export const schema = z.object({
  displayName: z.string().trim().min(1).max(80),
  bio: z.string().trim().max(500).default(""),
  storageFilename: z.string().max(500).nullable().optional(),
  isPrivate: z.boolean().optional(),
});
export type InputType = z.infer<typeof schema>;
export const updateProfile = async (body: InputType, init?: RequestInit) => {
  const response = await fetch("/_api/profile-update", { method:"POST", body:superjson.stringify(schema.parse(body)), ...init, headers:{"Content-Type":"application/json", ...(init?.headers??{})} });
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<{displayName:string;bio:string;avatarUrl:string|null;isPrivate:boolean}>(await response.text());
};