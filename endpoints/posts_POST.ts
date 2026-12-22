import superjson from "superjson";
import { getUrl } from "@floot/storage";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, OutputType } from "./posts_POST.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (!input.storageFilename.startsWith(`posts/${user.id}/`)) {
      return new Response(superjson.stringify({ error: "فایل انتخاب‌شده متعلق به حساب شما نیست." }), { status: 403 });
    }
    const stored = await getUrl({ visibility: "public", filename: input.storageFilename });
    if (!stored.ok) return new Response(superjson.stringify({ error: stored.error.message }), { status: 400 });
    const row = await db.insertInto("posts").values({
      userId: user.id,
      caption: input.caption,
      mediaUrl: stored.url,
      mediaType: input.mediaType,
      visibility: input.visibility,
      archivedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning(["id", "caption", "mediaUrl", "mediaType", "createdAt"]).executeTakeFirstOrThrow();
    return new Response(superjson.stringify({ id: String(row.id), caption: row.caption, mediaUrl: row.mediaUrl, mediaType: row.mediaType, createdAt: row.createdAt } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "انتشار پست انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}