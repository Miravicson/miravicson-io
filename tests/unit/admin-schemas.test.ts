import { describe, expect, it } from "vitest";
import {
  cvTagSchema,
  educationSchema,
  highlightSchema,
  idListSchema,
  optionalUrl,
  skillSchema,
  slugField,
} from "@/lib/admin/schemas";

const ID = "0b6c1a52-6f0e-4a7e-9a39-3c2f7c1d2e11";
const errors = (r: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) =>
  r.success
    ? []
    : (r.error?.issues ?? []).map((i) => `${String(i.path[0])}: ${i.message}`);

describe("admin form schemas", () => {
  it("slugs: lowercase, single dashes", () => {
    expect(slugField.parse("  My-Post ")).toBe("my-post");
    expect(slugField.safeParse("bad slug!").success).toBe(false);
    expect(slugField.safeParse("double--dash").success).toBe(false);
  });

  it("URLs: http(s) only, empty → null", () => {
    expect(optionalUrl.parse("")).toBeNull();
    expect(optionalUrl.parse("https://x.dev")).toBe("https://x.dev");
    expect(optionalUrl.safeParse("javascript:alert(1)").success).toBe(false);
    expect(optionalUrl.safeParse("not a url").success).toBe(false);
  });

  it("skills: aliases trimmed and de-duplicated; icon refs validated", () => {
    const base = {
      id: "",
      name: "Postgres",
      slug: "postgres",
      kind: "technical",
      icon: "iconify:simple-icons:postgresql",
      aliases: "pg, PSQL , pg",
      proficiency: "4",
      description_md: "",
    };
    const ok = skillSchema.parse(base);
    expect(ok.aliases).toEqual(["pg", "PSQL"]);
    expect(ok.proficiency).toBe(4);
    expect(ok.show_in_tech_stack).toBe(false);
    expect(
      errors(skillSchema.safeParse({ ...base, icon: "not-an-icon" }))
    ).toEqual(["icon: Pick an icon, or use iconify:<set>:<name>."]);
    expect(skillSchema.safeParse({ ...base, proficiency: "6" }).success).toBe(
      false
    );
  });

  it("highlights: priority 1–5", () => {
    const h = {
      id: "",
      experience_id: ID,
      text_md: "Did a thing",
      metric: "",
      impact: "",
    };
    expect(highlightSchema.parse({ ...h, priority: "1" }).priority).toBe(1);
    expect(highlightSchema.safeParse({ ...h, priority: "0" }).success).toBe(
      false
    );
  });

  it("CV tags: only domain or category groups (never a blog topic)", () => {
    const t = { id: "", name: "Backend", slug: "backend", description: "" };
    expect(cvTagSchema.parse({ ...t, group: "domain" }).group).toBe("domain");
    expect(cvTagSchema.safeParse({ ...t, group: "topic" }).success).toBe(false);
  });

  it("education: end date can't be before the start; courses de-duplicated", () => {
    const e = {
      id: "",
      institution: "Uni",
      url: "",
      study_type: "",
      area: "",
      score: "",
      courses: "Control, Control, Robotics",
      start_date: "2010-10-01",
      end_date: "2015-07-01",
    };
    expect(educationSchema.parse(e).courses).toEqual(["Control", "Robotics"]);
    expect(
      errors(educationSchema.safeParse({ ...e, end_date: "2009-01-01" }))
    ).toEqual(["end_date: The end date can't be before the start date."]);
  });

  it("checkbox id lists: uuids only, de-duplicated", () => {
    expect(idListSchema.parse([ID, ID])).toEqual([ID]);
    expect(idListSchema.safeParse(["not-a-uuid"]).success).toBe(false);
  });
});
