import superjson from "superjson";
export type NotificationItem = { id: string; type: "like" | "comment" | "follow"; postId: string | null; createdAt: Date; readAt: Date | null; actorId: number; username: string; displayName: string; avatarUrl: string | null };
export type OutputType = { notifications: NotificationItem[]; unreadCount: number };
export const getNotifications = async (): Promise<OutputType> => {
  const response = await fetch("/_api/notifications");
  if (!response.ok) throw new Error(superjson.parse<{error:string}>(await response.text()).error);
  return superjson.parse<OutputType>(await response.text());
};
