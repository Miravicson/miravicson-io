import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Header from "@/components/header";
import { Figure } from "@/lib/blog/components/image/render";
import { PostBody } from "@/lib/blog/render";
import { getPost, getPostSlugs, getRedirectedSlug } from "@/lib/content";
import { getPostPreview, isPreview } from "@/lib/content/preview";

/** dd.MM.yyyy in UTC, so the date doesn't depend on the server's timezone. */
function postDate(iso: string) {
  if (!iso) return "Not published";
  const [y, m, d] = new Date(iso).toISOString().slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

/**
 * With Cache Components the build fails if this returns no params, which
 * happens whenever nothing is published. The placeholder can't be a real slug
 * (slugs are [a-z0-9-]), so it renders the 404.
 */
const NO_POSTS = "__no-posts__";

export async function generateStaticParams() {
  const slugs = await getPostSlugs();
  return (slugs.length ? slugs : [NO_POSTS]).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  const title = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt;
  return {
    title,
    description,
    alternates: post.canonicalUrl
      ? { canonical: post.canonicalUrl }
      : undefined,
    robots: post.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? undefined,
      tags: post.tags.map((t) => t.name),
      ...(post.cover
        ? { images: [{ url: post.cover.url, alt: post.cover.alt }] }
        : {}),
    },
  };
}

export default async function Page({ params }: PageProps<"/articles/[slug]">) {
  const { slug } = await params;
  // Draft preview (admin only, see app/api/draft): the saved post, whatever
  // its status, read through the admin's session and never cached.
  const preview = await isPreview();
  const post = preview ? await getPostPreview(slug) : await getPost(slug);
  if (!post) {
    const current = await getRedirectedSlug(slug);
    if (current) permanentRedirect(`/articles/${current}`);
    notFound();
  }

  return (
    <>
      {preview ? (
        <form
          action="/api/draft/disable"
          method="post"
          role="status"
          className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3 bg-ink px-4 py-2 text-sm text-white"
        >
          <span>
            Draft preview · status: <strong>{post.status}</strong>
          </span>
          <input type="hidden" name="slug" value={post.slug} />
          <button type="submit" className="underline underline-offset-4">
            Exit preview
          </button>
        </form>
      ) : null}
      <Header className="mb-[2rem]">
        <div className="flex flex-col justify-between ssm:justify-start ssm:grid ssm:grid-cols-article ssm:items-center sm:relative sm:transform sm:translate-y-[-0.5rem] md:translate-y-[-1rem] bmd:translate-y-[-2.5rem]">
          <span className="mb-[0.25rem] text-[1.125rem]">
            {postDate(post.publishedAt)}
          </span>
          <h1 className="text-[2.25rem] leading-[1.3] font-medium ssm:justify-self-start">
            {post.title}
          </h1>
        </div>
      </Header>

      <section className="ssm:grid ssm:grid-cols-article">
        <div className="ssm:col-start-2">
          <article>
            {post.cover ? (
              <Figure item={post.cover} priority className="mt-0" media={{}} />
            ) : null}
            <PostBody markdown={post.bodyMd} />
          </article>
        </div>
      </section>
    </>
  );
}
