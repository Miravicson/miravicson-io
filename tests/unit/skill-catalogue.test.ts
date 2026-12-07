import { describe, expect, it } from "vitest";
import {
  CATALOGUE_SKILLS,
  CATALOGUE_TAGS,
  catalogueProblems,
} from "@/scripts/data/skill-catalogue.mts";

describe("skill catalogue", () => {
  it("has unique, valid slugs, known tags and installed icons", () => {
    expect(catalogueProblems()).toEqual([]);
  });

  it("only uses domain and category tags", () => {
    expect(
      CATALOGUE_TAGS.filter((t) => !["domain", "category"].includes(t.group))
    ).toEqual([]);
  });

  it("gives every technical skill a category", () => {
    const categories = new Set(
      CATALOGUE_TAGS.filter((t) => t.group === "category").map((t) => t.slug)
    );
    const missing = CATALOGUE_SKILLS.filter(
      (s) => !s.tags.some((t) => categories.has(t))
    ).map((s) => s.slug);
    expect(missing).toEqual([]);
  });
});
