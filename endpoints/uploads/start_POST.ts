import superjson from "superjson";
import { upload } from "@floot/storage";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { schema } from "./start_POST.schema";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const input = schema.parse(superjson.parse(await request.text()));
    const allowedMediaTypes = new Set([
      "image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif",
      "video/mp4", "video/webm", "video/quicktime", "video/3gpp",
    ]);
    if (!allowedMediaTypes.has(input.type.toLowerCase())) {
      return new Response(superjson.stringify({ error: "فرمت فایل پشتیبانی نمی‌شود. فقط عکس یا ویدئوی معتبر بارگذاری کنید." }), { status: 400 });
    }
    const safeName = input.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "media";
    const filename = `posts/${user.id}/${crypto.randomUUID()}-${safeName}`;
    // The presigned URL must be create-only: it cannot overwrite an existing
    // post/avatar/story file if the URL is reused during its validity window.
    const result = await upload({ visibility: "public", filename, contentType: input.type, sizeBytes: input.size, ifAbsent: true });
    if (!result.ok) return new Response(superjson.stringify({ error: result.error.message }), { status: 400 });
    return new Response(superjson.stringify({ ...result, storageFilename: filename }), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "آماده‌سازی بارگذاری انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}