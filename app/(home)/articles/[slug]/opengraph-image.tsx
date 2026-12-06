import { getPostSlugs } from "@/lib/content";
import { OG_SIZE, postCard } from "@/lib/og/post-card";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Article title card";

/** Prerender a card per post (the placeholder covers "no posts yet"). */
export async function generateStaticParams() {
  const slugs = await getPostSlugs();
  return (slugs.length ? slugs : ["__no-posts__"]).map((slug) => ({ slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return postCard((await params).slug);
}
