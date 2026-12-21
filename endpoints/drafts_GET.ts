import superjson from "superjson";
import { getUrl } from "@floot/storage";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { OutputType } from "./drafts_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const rows = await db.selectFrom("postDrafts").select(["id", "caption", "updatedAt", "mediaUrl", "mediaType"]).where("userId", "=", user.id).orderBy("updatedAt", "desc").limit(50).execute();
    const drafts = await Promise.all(rows.map(async row => {
      const storageFilename = row.mediaUrl;
      const visibility = storageFilename?.startsWith(`posts/${user.id}/`) ? "public" : "private";
      const resolved = storageFilename ? await getUrl({ visibility, filename: storageFilename }) : null;
      return { id: String(row.id), caption: row.caption, updatedAt: row.updatedAt, mediaUrl: resolved?.ok ? resolved.url : null, storageFilename, mediaType: row.mediaType as "image" | "video" | null };
    }));
    return new Response(superjson.stringify({ drafts } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "دریافت پیش‌نویس‌ها انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}

