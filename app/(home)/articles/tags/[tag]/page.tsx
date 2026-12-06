import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostGrid } from "@/components/blog/post-card";
import { TopicChips } from "@/components/blog/topic-chips";
import Header from "@/components/header";
import {
  getPublishedPosts,
  getTopic,
  postsWithTopic,
  topicsOf,
} from "@/lib/content";
import { FEED_LINKS } from "@/lib/feeds/links";

/** Cache Components needs at least one param; this one can't be a slug. */
const NONE = "__none__";

export async function generateStaticParams() {
  const tags = topicsOf(await getPublishedPosts()).map((t) => t.slug);
  return (tags.length ? tags : [NONE]).map((tag) => ({ tag }));
}

/** The topic and its live posts, or null (404). */
async function load(slug: string) {
  const [topic, all] = await Promise.all([getTopic(slug), getPublishedPosts()]);
  const posts = postsWithTopic(all, slug);
  return topic && posts.length ? { topic, posts, all } : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/articles/tags/[tag]">): Promise<Metadata> {
  const data = await load((await params).tag);
  if (!data) return {};
  return {
    title: `${data.topic.name} articles`,
    description:
      data.topic.description ??
      `Articles by Victor Ughonu about ${data.topic.name}.`,
    alternates: {
      canonical: `/articles/tags/${data.topic.slug}`,
      types: FEED_LINKS,
    },
  };
}

export default async function TopicPage({
  params,
}: PageProps<"/articles/tags/[tag]">) {
  const data = await load((await params).tag);
  if (!data) notFound();
  const { topic, posts, all } = data;
  return (
    <>
      <Header>
        <p className="mb-2 text-[1rem] font-normal">
          <Link href="/articles" className="underline underline-offset-4">
            Articles
          </Link>{" "}
          / Topic
        </p>
        <h1 className="m-0 text-[1em] leading-none font-bold">{topic.name}</h1>
      </Header>
      <div className="flex flex-col gap-6 pt-[2rem]">
        {topic.description ? (
          <p className="max-w-2xl text-[1.125rem] leading-[1.7] text-paragraph-text">
            {topic.description}
          </p>
        ) : null}
        <p className="text-secondary-text">
          {posts.length} {posts.length === 1 ? "article" : "articles"}
        </p>
        <TopicChips topics={topicsOf(all)} active={topic.slug} />
      </div>
      <PostGrid posts={posts} className="pt-[3rem] pb-[4rem]" />
    </>
  );
}
