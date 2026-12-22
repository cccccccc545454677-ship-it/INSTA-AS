import superjson from "superjson";
import { getUrl } from "@floot/storage";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { schema, type OutputType } from "./stories_POST.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    if (!input.storageFilename.startsWith(`posts/${user.id}/`)) return new Response(superjson.stringify({ error: "فایل انتخاب‌شده متعلق به حساب شما نیست." }), { status: 403, headers: { "Content-Type": "application/json" } });
    const stored = await getUrl({ visibility: "public", filename: input.storageFilename });
    if (!stored.ok) return new Response(superjson.stringify({ error: stored.error.message }), { status: 400, headers: { "Content-Type": "application/json" } });
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 24 * 60 * 60 * 1000);
    const row = await db.insertInto("stories").values({ userId: user.id, mediaUrl: stored.url, mediaType: input.mediaType, visibility: input.visibility, createdAt, expiresAt }).returning(["id", "mediaUrl", "mediaType", "visibility", "createdAt", "expiresAt"]).executeTakeFirstOrThrow();
    return new Response(superjson.stringify({ story: { ...row, id: String(row.id) } } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) { return new Response(superjson.stringify({ error: error instanceof Error ? error.message : "انتشار استوری انجام نشد." }), { status: 400, headers: { "Content-Type": "application/json" } }); }
}