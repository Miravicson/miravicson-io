/**
 * CV data (Phase 7a): skill tags, tags on skills, a role's skills and
 * highlights, CV sections, and "show on CV" for posts. Works on the fixture
 * skills, tags, role and post only.
 */
import { expect, type Locator, test } from "@playwright/test";
import { db } from "./support/env.mts";
import { FX, fixtureIds } from "./support/fixtures.mts";
import {
  collectErrors,
  formWith,
  hydrated,
  open,
  row,
  section,
  submit,
} from "./support/helpers";

test.describe.configure({ mode: "serial" });

let errors: string[];
let ids: Awaited<ReturnType<typeof fixtureIds>>;
test.beforeAll(async () => {
  ids = await fixtureIds();
});
test.beforeEach(({ page }) => {
  errors = collectErrors(page);
  page.on("dialog", (d) => d.accept());
});
test.afterEach(() => expect(errors).toEqual([]));

const count = async (table: string, column: string, value: string) =>
  (
    await db
      .from(table)
      .select("*", { count: "exact", head: true })
      .eq(column, value)
  ).count;

/** Adds a hidden input to a form, as a tampered request would. */
async function smuggle(form: Locator, name: string, value: string) {
  await form.evaluate(
    (f, [n, v]) => {
      const i = document.createElement("input");
      i.type = "hidden";
      i.name = n;
      i.value = v;
      f.appendChild(i);
    },
    [name, value]
  );
}

test("skill tags page: add a domain; duplicates and blog topics stay out", async ({
  page,
}) => {
  await open(page, "/admin/tags");
  await expect(page.locator('nav a[href="/admin/tags"]')).toBeVisible();
  await expect(page.locator('nav a[href="/admin/cv"]')).toBeVisible();
  await expect(page.locator(`input[value="${FX.domain.slug}"]`)).toHaveCount(1);
  await expect(page.locator(`input[value="${FX.topicA.slug}"]`)).toHaveCount(0);

  const add = section(page, "Add a tag").locator("form");
  await add.getByLabel("Name", { exact: true }).fill("E2E Embedded");
  await add.getByLabel("Slug", { exact: true }).fill("e2e-embedded");
  expect(await submit(add, "Add tag")).toBe("Tag added.");
  expect(
    (await row<{ group: string }>("tags", "group", { slug: "e2e-embedded" }))
      ?.group
  ).toBe("domain");

  await add.getByLabel("Name", { exact: true }).fill("Dup");
  await add.getByLabel("Slug", { exact: true }).fill(FX.domain.slug);
  expect(await submit(add, "Add tag")).toMatch(/already used/);
});

test("tags on a skill: saved, kept, topics refused, ticks kept on error", async ({
  page,
}) => {
  const skill = ids.skills[0];
  const links = () => count("skill_tags", "skill_id", skill);
  await open(page, `/admin/skills/${skill}`);
  const form = page.locator("main form").first();
  await expect(form.locator("fieldset")).toContainText(
    /Domains[\s\S]*Categories/
  );
  await form.locator(`input[name="tag_ids"][value="${ids.domain}"]`).check();
  await form.locator(`input[name="tag_ids"][value="${ids.category}"]`).check();
  expect(await submit(form)).toBe("Skill saved.");
  expect(await links()).toBe(2);

  await open(page, `/admin/skills/${skill}`);
  await expect(form.locator(`input[value="${ids.domain}"]`)).toBeChecked();
  await expect(form.locator(`input[value="${ids.category}"]`)).toBeChecked();

  // A blog topic's id sent anyway is refused.
  await smuggle(form, "tag_ids", ids.topicA);
  expect(await submit(form)).toMatch(/Invalid tags/);
  expect(await links()).toBe(2);

  // A failed save keeps what was ticked.
  await open(page, `/admin/skills/${skill}`);
  const embedded = (await row<{ id: string }>("tags", "id", {
    slug: "e2e-embedded",
  }))!.id;
  await form.locator(`input[value="${embedded}"]`).check();
  await form.getByLabel("Name", { exact: true }).fill("");
  expect(await submit(form)).toMatch(/fix/i);
  await expect(form.locator(`input[value="${embedded}"]`)).toBeChecked();

  await open(page, "/admin/skills");
  await expect(page.locator(`li[data-id="${skill}"]`)).toContainText(
    FX.domain.name
  );
  await expect(page.locator(`li[data-id="${skill}"]`)).toContainText(
    FX.category.name
  );
});

test("a role's skills and highlights", async ({ page }) => {
  const [a, b, c, d] = ids.skills;
  const highlights = async () =>
    (
      await db
        .from("experience_highlights")
        .select("id, text_md")
        .eq("experience_id", ids.role)
        .order("sort_order")
    ).data ?? [];
  await open(page, `/admin/experience/${ids.role}`);
  await expect(page.locator("main")).toContainText(
    "Pick the role's skills above first."
  );

  const roleSkills = section(page, "Skills used").locator("form");
  for (const s of [a, b, c])
    await roleSkills.locator(`input[value="${s}"]`).check();
  expect(await submit(roleSkills, "Save skills")).toBe("Skills saved.");
  expect(await count("experience_skills", "experience_id", ids.role)).toBe(3);

  // Split the summary into one highlight per sentence.
  const hl = section(page, "Highlights");
  // (The form goes away once the role has highlights: no status to wait for.)
  await page
    .getByRole("button", { name: "Split the summary into highlights" })
    .click();
  await expect.poll(async () => (await highlights()).length).toBe(3);
  const rows = await highlights();
  expect(rows.map((h) => h.text_md)).toEqual([
    "Reduced transaction costs by 70%.",
    "Led backend work on the payments API.",
    "Shipped v2.5 on time.",
  ]);
  await open(page, `/admin/experience/${ids.role}`);
  await expect(
    page.getByRole("button", { name: "Split the summary into highlights" })
  ).toHaveCount(0);

  // A highlight picks only from the role's skills.
  const second = hl
    .locator("form")
    .filter({ has: page.locator(`input[name="id"][value="${rows[1].id}"]`) });
  await expect(second.locator('input[name="skill_ids"]')).toHaveCount(3);
  await second.locator(`input[name="skill_ids"][value="${a}"]`).check();
  expect(await submit(second)).toBe("Highlight saved.");
  expect(await count("highlight_skills", "highlight_id", rows[1].id)).toBe(1);

  // A skill that isn't on the role is refused.
  const first = hl
    .locator("form")
    .filter({ has: page.locator(`input[name="id"][value="${rows[0].id}"]`) });
  await smuggle(first, "skill_ids", d);
  expect(await submit(first)).toMatch(/Add the skill to the role first/);

  // Taking a skill off the role unlinks it from its highlights.
  await open(page, `/admin/experience/${ids.role}`);
  await roleSkills.locator(`input[value="${a}"]`).uncheck();
  await submit(roleSkills, "Save skills");
  expect(await count("highlight_skills", "highlight_id", rows[1].id)).toBe(0);

  // Add a highlight.
  await open(page, `/admin/experience/${ids.role}`);
  const add = formWith(hl, "Add highlight").filter({
    has: page.getByRole("button", { name: "Add highlight" }),
  });
  await add
    .getByLabel("Highlight", { exact: true })
    .fill("Mentored four engineers.");
  expect(await submit(add, "Add highlight")).toBe("Highlight added.");
  expect((await highlights()).length).toBe(4);
});

test("CV sections: education, languages, certifications", async ({ page }) => {
  const education = async () =>
    (
      await db
        .from("education")
        .select("id, courses, is_visible")
        .ilike("institution", "E2E%")
    ).data ?? [];
  const total = (await db.from("education").select("id")).data?.length ?? 0;
  await open(page, "/admin/cv");
  const addEducation = formWith(
    section(page, "Education"),
    "Institution"
  ).filter({
    has: page.getByRole("button", { name: "Add", exact: true }),
  });
  const fill = async (form: Locator, values: Record<string, string>) => {
    for (const [label, value] of Object.entries(values)) {
      await form.getByLabel(label, { exact: true }).fill(value);
    }
  };
  await fill(addEducation, {
    Institution: "E2E University",
    Degree: "B.Eng.",
    Start: "2010-10-01",
    End: "2009-07-01",
  });
  expect(await submit(addEducation, "Add")).toMatch(/fix/i);
  await expect(addEducation).toContainText("can't be before");

  await fill(addEducation, {
    End: "2015-07-01",
    "Notable courses": "Control Systems, Control Systems, Robotics",
  });
  expect(await submit(addEducation, "Add")).toBe("Education added.");
  const [edu] = await education();
  expect(edu.courses).toEqual(["Control Systems", "Robotics"]);
  expect(edu.is_visible).toBe(true);

  const addLanguage = formWith(section(page, "Languages"), "Fluency").filter({
    has: page.getByRole("button", { name: "Add", exact: true }),
  });
  await fill(addLanguage, { Language: "E2E Esperanto", Fluency: "Native" });
  expect(await submit(addLanguage, "Add")).toBe("Language added.");
  await fill(addLanguage, { Language: "E2E Esperanto" });
  expect(await submit(addLanguage, "Add")).toMatch(/already used/);

  const addCert = formWith(
    section(page, "Certifications"),
    "Verification link"
  ).filter({
    has: page.getByRole("button", { name: "Add", exact: true }),
  });
  await fill(addCert, {
    Name: "E2E Certificate",
    "Verification link": "not a url",
  });
  await submit(addCert, "Add");
  await expect(addCert).toContainText("full URL");

  await open(page, "/admin/cv");
  await expect(section(page, "Education").locator("h2")).toHaveText(
    `Education (${total + 1})`
  );
  await section(page, "Education")
    .locator("form")
    .filter({ has: page.locator(`input[name="id"][value="${edu.id}"]`) })
    .getByRole("button", { name: "Delete" })
    .click();
  await expect.poll(async () => (await education()).length).toBe(0);
});

test("a post can be listed under Publications on the CV", async ({ page }) => {
  await open(page, `/admin/posts/${ids.other}`);
  await expect(
    page.locator('.mdxeditor [contenteditable="true"]').first()
  ).toBeVisible({ timeout: 30_000 });
  await hydrated(page);
  await page.getByLabel("List under Publications on the CV").check();
  await page
    .locator("main")
    .getByRole("button", { name: "Save", exact: true })
    .click();
  await expect
    .poll(
      async () =>
        (
          await row<{ show_on_cv: boolean }>("posts", "show_on_cv", {
            id: ids.other,
          })
        )?.show_on_cv
    )
    .toBe(true);
});
