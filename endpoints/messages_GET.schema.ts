import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({ userId: z.coerce.number().int().positive().optional() });
export type MessageContact = { userId: number; username: string; displayName: string; avatarUrl: string | null };
export type DirectMessage = { id: string; senderId: number; receiverId: number; body: string; createdAt: Date; readAt: Date | null };
export type OutputType = { contacts: MessageContact[]; messages: DirectMessage[]; selectedUserId: number | null };
export const getMessages = async (userId?: number, init?: RequestInit): Promise<OutputType> => {
  const query = userId ? `?userId=${userId}` : "";
  const response = await fetch(`/_api/messages${query}`, init);
  if (!response.ok) { const result = superjson.parse<{error:string}>(await response.text()); throw new Error(result.error); }
  return superjson.parse<OutputType>(await response.text());
};
