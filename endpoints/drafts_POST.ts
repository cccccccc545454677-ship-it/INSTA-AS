import superjson from "superjson";
import { getUrl } from "@floot/storage";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, OutputType } from "./drafts_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    let mediaUrl: string | null = null;
    if (input.storageFilename) {
      if (!input.storageFilename.startsWith(`drafts/${user.id}/`) || !input.mediaType) return new Response(superjson.stringify({ error: "فایل پیش‌نویس معتبر نیست." }), { status: 403 });
      const stored = await getUrl({ visibility: "private", filename: input.storageFilename });
      if (!stored.ok) return new Response(superjson.stringify({ error: stored.error.message }), { status: 400 });
      mediaUrl = input.storageFilename;
    }
    const row = await db.insertInto("postDrafts").values({ userId: user.id, caption: input.caption, mediaUrl, mediaType: input.mediaType ?? null, updatedAt: new Date() }).returning(["id", "caption", "updatedAt", "mediaType"]).executeTakeFirstOrThrow();
    const media = mediaUrl ? await getUrl({visibility:"private",filename:mediaUrl}) : null;
    return new Response(superjson.stringify({ id: String(row.id), caption: row.caption, updatedAt: row.updatedAt, mediaUrl: media?.ok ? media.url : null, mediaType: row.mediaType as "image" | "video" | null } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ذخیره پیش‌نویس انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}


