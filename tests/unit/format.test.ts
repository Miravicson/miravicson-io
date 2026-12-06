import { describe, expect, it } from "vitest";
import { postDate, readingTime, wasUpdated } from "@/components/blog/format";
import { sentences } from "@/lib/admin/text";

describe("post dates and reading time", () => {
  it("formats dates as dd.MM.yyyy in UTC (not the server's timezone)", () => {
    expect(postDate("2026-03-31T23:30:00.000Z")).toBe("31.03.2026");
    expect(postDate("2026-04-01T00:30:00+02:00")).toBe("31.03.2026");
    expect(postDate(null)).toBe("Not published");
  });

  it("reading time label", () => {
    expect(readingTime(4)).toBe("4 min read");
    expect(readingTime(0)).toBeNull();
    expect(readingTime(null)).toBeNull();
  });

  it("'Updated' only for edits more than a day after publishing", () => {
    const pub = "2026-01-01T10:00:00Z";
    expect(wasUpdated(pub, "2026-01-01T20:00:00Z")).toBe(false);
    expect(wasUpdated(pub, "2026-01-03T10:00:00Z")).toBe(true);
    expect(wasUpdated(pub, null)).toBe(false);
  });
});

describe("sentences (role summary → draft highlights)", () => {
  it("splits on sentence ends and keeps the punctuation", () => {
    expect(
      sentences(
        "Reduced costs by 70%. Led the migration! Shipped v2.5 on time? Yes"
      )
    ).toEqual([
      "Reduced costs by 70%.",
      "Led the migration!",
      "Shipped v2.5 on time?",
      "Yes",
    ]);
  });

  it("doesn't split abbreviations followed by lowercase, or decimals", () => {
    expect(sentences("Used tools e.g. docker and k8s. Cut 2.5s off.")).toEqual([
      "Used tools e.g. docker and k8s.",
      "Cut 2.5s off.",
    ]);
  });

  it("joins wrapped lines and drops empty bits", () => {
    expect(sentences("  First line\ncontinues.  \n\n Next.  ")).toEqual([
      "First line continues.",
      "Next.",
    ]);
    expect(sentences("")).toEqual([]);
  });
});
