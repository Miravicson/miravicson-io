import type { Element, Root } from "hast";
import { toHtml } from "hast-util-to-html";
import { describe, expect, it } from "vitest";
import { analyzeMarkdown } from "@/lib/blog/analyze";
import {
  markdownToHast,
  mediaIdsIn,
  slugify,
  tocOf,
} from "@/lib/blog/pipeline";

const MEDIA_ID = "0b6c1a52-6f0e-4a7e-9a39-3c2f7c1d2e11";

/** The rendered tree as HTML, for readable assertions. */
async function html(markdown: string) {
  return toHtml(await markdownToHast(markdown));
}

/** Every element in the tree with the given tag name. */
function find(tree: Root, tagName: string): Element[] {
  const out: Element[] = [];
  const walk = (node: Root | Element) => {
    for (const child of node.children) {
      if (child.type !== "element") continue;
      if (child.tagName === tagName) out.push(child);
      walk(child);
    }
  };
  walk(tree);
  return out;
}

describe("markdownToHast: posts are data, never code", () => {
  it("drops raw HTML, scripts and event handlers", async () => {
    const out = await html(
      'Hi <script>alert(1)</script> <img src=x onerror="alert(2)"> <b>bold</b>'
    );
    expect(out).not.toMatch(/<script|onerror|alert\(2\)/);
    expect(out).not.toContain("<b>");
  });

  it("drops javascript: links", async () => {
    const out = await html("[click](javascript:alert(1))");
    expect(out).not.toContain("javascript:");
  });

  it("renders GFM (tables, strikethrough, task lists)", async () => {
    const out = await html(
      "| a | b |\n| - | - |\n| 1 | 2 |\n\n~~old~~\n\n- [x] done"
    );
    expect(out).toContain("<table>");
    expect(out).toContain("<del>old</del>");
    expect(out).toMatch(/type="checkbox"/);
  });
});

describe("markdownToHast: registry directives", () => {
  it("turns a valid directive into its x- element", async () => {
    const out = await html("A :highlight[key point] here.");
    expect(out).toContain("<x-highlight>key point</x-highlight>");
  });

  it("renders an unknown directive as its text", async () => {
    const out = await html("Before :shout[loud words] after.");
    expect(out).toContain("loud words");
    expect(out).not.toMatch(/x-shout|<shout/);
  });

  it("renders an invalid directive (bad attribute) as its content", async () => {
    const out = await html(':::callout{type="purple"}\nInside text\n:::');
    expect(out).toContain("Inside text");
    expect(out).not.toContain("x-callout");
  });

  it("uses a callout's label as its title", async () => {
    const tree = await markdownToHast(
      ':::callout[Heads up]{type="warning"}\nBody\n:::'
    );
    const [callout] = find(tree, "x-callout");
    expect(callout.properties).toMatchObject({
      type: "warning",
      title: "Heads up",
    });
  });

  it("accepts media: refs for images and rejects other schemes", async () => {
    const ok = await markdownToHast(`::image{src="media:${MEDIA_ID}"}`);
    expect(find(ok, "x-image")).toHaveLength(1);
    const bad = await markdownToHast('::image{src="http://example.com/a.png"}');
    expect(find(bad, "x-image")).toHaveLength(0);
  });

  it("lifts images out of paragraphs (no <figure> inside <p>)", async () => {
    const tree = await markdownToHast(
      `Before ![alt](media:${MEDIA_ID}) after.`
    );
    const paragraphs = find(tree, "p");
    expect(paragraphs.map((p) => toHtml(p).replace(/\s+/g, " "))).toEqual([
      "<p>Before </p>",
      "<p> after.</p>",
    ]);
    expect(
      paragraphs.flatMap((p) => find({ ...p, type: "root" } as never, "img"))
    ).toEqual([]);
    expect(find(tree, "img")).toHaveLength(1);
  });

  it("collects the media ids images refer to", async () => {
    const tree = await markdownToHast(
      `![a](media:${MEDIA_ID})\n\n::image{src="media:${MEDIA_ID.toUpperCase()}"}`
    );
    expect(mediaIdsIn(tree)).toEqual([MEDIA_ID]);
  });
});

describe("markdownToHast: code blocks", () => {
  it("highlights code and keeps the fence's title and source", async () => {
    const tree = await markdownToHast(
      '```ts title="x.ts" {2} showLineNumbers\nconst a = 1;\nconst b = 2;\n```'
    );
    const [code] = find(tree, "x-code");
    expect(code.properties).toMatchObject({
      title: "x.ts",
      lang: "ts",
      code: "const a = 1;\nconst b = 2;",
    });
    const out = toHtml(code);
    expect(out).toContain("line-numbers");
    expect(out).toContain("highlighted");
  });

  it("falls back to plain text for an unknown language", async () => {
    const tree = await markdownToHast("```nosuchlang\nplain\n```");
    expect(find(tree, "x-code")[0].properties.code).toBe("plain");
  });
});

describe("headings and the table of contents", () => {
  it("gives headings ids from their text, de-duplicated", async () => {
    const tree = await markdownToHast(
      "## First heading\n\n## First heading\n\n### Sub, heading!\n\n#### Deep"
    );
    expect(find(tree, "h2").map((h) => h.properties.id)).toEqual([
      "first-heading",
      "first-heading-1",
    ]);
    expect(find(tree, "h3")[0].properties.id).toBe("sub-heading");
  });

  it("lists level 2 and 3 headings (a # counts as level 2)", async () => {
    const tree = await markdownToHast(
      "# Top\n\n## Two\n\n### Three\n\n#### Four"
    );
    expect(tocOf(tree)).toEqual([
      { id: "top", text: "Top", depth: 2 },
      { id: "two", text: "Two", depth: 2 },
      { id: "three", text: "Three", depth: 3 },
    ]);
  });

  it("slugify handles accents, symbols and empty text", () => {
    expect(slugify("Crème Brûlée & Co.")).toBe("creme-brulee-co");
    expect(slugify("!!!")).toBe("section");
  });
});

describe("analyzeMarkdown", () => {
  it("counts words, reading time, code and the excerpt", () => {
    const words = Array.from({ length: 450 }, () => "word").join(" ");
    const facts = analyzeMarkdown(
      `First *paragraph* here.\n\n${words}\n\n## A\n\n### B\n\n\`\`\`mermaid\ngraph TD\n\`\`\``
    );
    expect(facts.excerpt).toBe("First paragraph here.");
    expect(facts.wordCount).toBe(3 + 450 + 2);
    expect(facts.readingTimeMin).toBe(2);
    expect(facts.hasCode).toBe(true);
    expect(facts.hasMermaid).toBe(true);
    expect(facts.headings).toEqual([
      { depth: 2, text: "A" },
      { depth: 3, text: "B" },
    ]);
  });

  it("shortens a long first paragraph to 200 characters at a word", () => {
    const long = "lorem ipsum ".repeat(40).trim();
    const { excerpt } = analyzeMarkdown(long);
    expect(excerpt.length).toBeLessThanOrEqual(200);
    expect(excerpt.endsWith("…")).toBe(true);
    // Cut at a word boundary, never mid-word.
    expect(excerpt).toMatch(/(lorem|ipsum)…$/);
  });

  it("reading time is at least a minute", () => {
    expect(analyzeMarkdown("Short.").readingTimeMin).toBe(1);
  });
});
