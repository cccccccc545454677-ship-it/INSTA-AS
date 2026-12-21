import superjson from "superjson";
import { db } from "../helpers/db";
import { getServerUserSession } from "../helpers/getServerUserSession";
import { OutputType } from "./archive_GET.schema";
export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const rows = await db.selectFrom("posts").select(["id", "caption", "mediaUrl", "mediaType", "archivedAt", "createdAt"]).where("userId", "=", user.id).where("archivedAt", "is not", null).orderBy("archivedAt", "desc").limit(100).execute();
    const posts = rows.map(row => ({ ...row, id: String(row.id) }));
    return new Response(superjson.stringify({ posts } satisfies OutputType), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "دریافت آرشیو انجام نشد.";
    return new Response(superjson.stringify({ error: message }), { status: 401, headers: { "Content-Type": "application/json" } });
  }
}

