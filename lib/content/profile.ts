import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { MEDIA_COLUMNS, urlOrNull } from "./media";
import type { Profile, SiteSeo, SocialLink } from "./types";

export async function getProfile(): Promise<Profile> {
  "use cache";
  cacheTag("profile");
  cacheLife("max");

  const { data, error } = await createPublicClient()
    .from("profile")
    .select(
      `*, avatar:avatar_id(${MEDIA_COLUMNS}), avatar_small:avatar_small_id(${MEDIA_COLUMNS})`
    )
    .maybeSingle();
  if (error) throw new Error(`Could not load the profile: ${error.message}`);
  // Fail the build rather than ship an empty site.
  if (!data) throw new Error("The profile row is missing. Run the seed.");

  return {
    name: data.name,
    designation: data.designation,
    headlineLines: (data.headline ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    email: data.email,
    location: data.location,
    githubUsername: data.github_username,
    avatarUrl: urlOrNull(data.avatar),
    avatarSmallUrl: urlOrNull(data.avatar_small),
    aboutTitle: data.about_title,
    aboutParagraphs: data.about_md
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean),
    currentProject: data.current_project,
    currentProjectUrl: data.current_project_url,
    resumeUrl: data.resume_url,
    seo: data.seo as unknown as SiteSeo,
  };
}

export async function getSocialLinks(): Promise<SocialLink[]> {
  "use cache";
  cacheTag("social-links");
  cacheLife("max");

  const { data, error } = await createPublicClient()
    .from("social_links")
    .select("network, label, url, icon, show_in_header, show_in_footer")
    .order("sort_order");
  if (error) throw new Error(`Could not load social links: ${error.message}`);

  return data.map((s) => ({
    network: s.network,
    label: s.label,
    url: s.url,
    icon: s.icon,
    showInHeader: s.show_in_header,
    showInFooter: s.show_in_footer,
  }));
}

/**
 * The site's absolute URL without a trailing slash (profile SEO `baseUrl`),
 * for feeds, the sitemap and structured data.
 */
export async function getSiteUrl(): Promise<string> {
  const { seo } = await getProfile();
  return (seo.baseUrl ?? "https://www.miravicson.com").replace(/\/+$/, "");
}
