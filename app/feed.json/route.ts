import { jsonFeed } from "@/lib/feeds";

export async function GET() {
  return new Response(await jsonFeed(), {
    headers: { "Content-Type": "application/feed+json; charset=utf-8" },
  });
}
