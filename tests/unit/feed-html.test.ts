import { beforeEach, describe, expect, it, vi } from "vitest";
import { markdownToHast } from "@/lib/blog/pipeline";

const MEDIA_ID = "0b6c1a52-6f0e-4a7e-9a39-3c2f7c1d2e11";

// postHtml reads the cached tree and the media rows; in a unit test the
// pipeline runs directly and the media lookup is a fixed record.
vi.mock("@/lib/blog/tree", () => ({ bodyTree: markdownToHast }));
vi.mock("@/lib/content/media", () => ({
  getMediaByIds: vi.fn(async () => ({
    [MEDIA_ID]: {
      id: MEDIA_ID,
      url: "https://cdn.example.com/a.png",
      alt: "Stored alt",
      caption: "Stored caption",
    },
  })),
}));

const { postHtml } = await import("@/lib/blog/html");
const BASE = "https://www.example.com";

describe("postHtml (feed readers get plain HTML)", () => {
  let out: string;
  beforeEach(async () => {
    out = await postHtml(
      [
        "Intro with :highlight[marked] and a [local link](/about) and [ext](https://x.dev).",
        "",
        `::image{src="media:${MEDIA_ID}" caption="A caption"}`,
        "",
        `![](media:${MEDIA_ID})`,
        "",
        ':::callout{type="tip"}\nInside.\n:::',
        "",
        ":::callout[Custom title]\nMore.\n:::",
        "",
        '```ts title="x.ts"\nconst a = 1 < 2;\n```',
        "",
        "## A heading",
      ].join("\n"),
      BASE
    );
  });

  it("turns highlights into <mark>", () => {
    expect(out).toContain("<mark>marked</mark>");
  });

  it("makes site-relative links absolute and leaves others alone", () => {
    expect(out).toContain(`href="${BASE}/about"`);
    expect(out).toContain('href="https://x.dev"');
  });

  it("resolves media refs to figures with captions", () => {
    expect(out).toContain(
      '<figure><img src="https://cdn.example.com/a.png" alt="Stored alt"><figcaption>A caption</figcaption></figure>'
    );
    // A plain Markdown image falls back to the stored caption.
    expect(out).toContain("<figcaption>Stored caption</figcaption>");
    expect(out).not.toContain("media:");
  });

  it("turns callouts into asides with a label (type or title)", () => {
    expect(out).toContain("<aside><p><strong>Tip</strong></p>");
    expect(out).toContain("<strong>Custom title</strong>");
  });

  it("writes code as plain <pre><code>, escaped, with its title", () => {
    expect(out).toContain(
      "<p><code>x.ts</code></p><pre><code>const a = 1 &#x3C; 2;</code></pre>"
    );
    expect(out).not.toMatch(/x-code|shiki|style="/);
  });

  it("keeps heading ids and has no custom elements left", () => {
    expect(out).toContain('<h2 id="a-heading">A heading</h2>');
    expect(out).not.toMatch(/<x-/);
  });
});
