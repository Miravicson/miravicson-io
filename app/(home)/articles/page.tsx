import type { Metadata } from "next";
import ArticleGroup from "@/components/article-group";
import Header from "@/components/header";
import { getPublishedPosts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Articles",
  description:
    "Where Victor Ughonu shares his thoughts about technology, work and life.",
};

export default async function Articles() {
  const posts = await getPublishedPosts();
  return (
    <>
      <Header>
        <h1 className={`font-bold leading-[1] text-[1em] m-0`}>Articles</h1>
      </Header>
      <ArticleGroup
        articles={posts.map((p) => ({
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          date: p.publishedAt,
          thumbnail: p.coverUrl ?? undefined,
        }))}
      />
    </>
  );
}
