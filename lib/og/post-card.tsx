import "server-only";
import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { getPost, getProfile } from "@/lib/content";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * An image as a data URL, for ImageResponse (which only reads PNG and JPEG).
 * Cached, so the card is built without a network call each time. Null for
 * other formats, failures, or files over 4 MB.
 */
async function imageData(url: string): Promise<string | null> {
  "use cache";
  cacheLife("max");
  try {
    const res = await fetch(url);
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(png|jpe?g)$/.test(type)) return null;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > 4 * 1024 * 1024) return null;
    return `data:${type};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}

const BG = "#161616";
const TEXT = "#f5f5f5";
const MUTED = "#a3a3a3";

/** The social card for /articles/<slug>: a custom image, or a generated one. */
export async function postCard(slug: string) {
  const [post, profile] = await Promise.all([getPost(slug), getProfile()]);
  const custom = post?.ogImageUrl ? await imageData(post.ogImageUrl) : null;
  if (custom) {
    return new ImageResponse(
      // biome-ignore lint/performance/noImgElement: ImageResponse markup
      <img
        src={custom}
        alt=""
        width={OG_SIZE.width}
        height={OG_SIZE.height}
        style={{ objectFit: "cover" }}
      />,
      OG_SIZE
    );
  }
  const cover = post?.coverUrl ? await imageData(post.coverUrl) : null;
  const title = post?.title ?? profile.name;
  const meta = [
    post?.readingTimeMin ? `${post.readingTimeMin} min read` : null,
    ...(post?.tags.slice(0, 3).map((t) => t.name) ?? []),
  ].filter(Boolean);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: BG,
        color: TEXT,
      }}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 64px 56px",
        }}
      >
        <div style={{ display: "flex", fontSize: 28, color: MUTED }}>
          {profile.name} · Articles
        </div>
        <div
          style={{
            display: "flex",
            fontSize: title.length > 60 ? 52 : 64,
            fontWeight: 700,
            lineHeight: 1.15,
            letterSpacing: "-0.01em",
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", fontSize: 26, color: MUTED }}>
          {meta.join("  ·  ")}
        </div>
      </div>
      {cover ? (
        // biome-ignore lint/performance/noImgElement: ImageResponse markup
        <img
          src={cover}
          alt=""
          width={420}
          height={OG_SIZE.height}
          style={{ objectFit: "cover" }}
        />
      ) : null}
    </div>,
    OG_SIZE
  );
}
