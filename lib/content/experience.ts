import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Experience } from "./types";

/** Visible roles, most recent first (sort_order). */
export async function getExperiences(): Promise<Experience[]> {
  "use cache";
  cacheTag("experiences");
  cacheLife("max");

  const { data, error } = await createPublicClient()
    .from("experiences")
    .select(
      "title, employment_type, start_date, end_date, summary_md, organization:organization_id(name, url)"
    )
    .order("sort_order");
  if (error) throw new Error(`Could not load experience: ${error.message}`);

  return data.map((e) => ({
    title: e.title,
    company: e.organization.name,
    companyUrl: e.organization.url,
    employmentType: e.employment_type,
    startDate: e.start_date,
    endDate: e.end_date,
    summary: e.summary_md,
  }));
}
