/**
 * Content shapes used by pages and components. They are deliberately free of
 * Supabase types: only lib/content/* knows where the data comes from.
 */

export interface SiteSeo {
  summary: {
    title: string;
    description: string;
    image?: string;
    type?: string;
  };
  /** Older rows may still hold a comma-separated string. */
  keywords?: string[] | string;
  author?: string;
  baseUrl?: string;
  ogSiteName?: string;
  twitterSite?: string;
}

export interface Profile {
  name: string;
  designation: string;
  /** Hero heading, one entry per line (e.g. ["Senior", "Software", "Engineer."]). */
  headlineLines: string[];
  email: string | null;
  location: string | null;
  githubUsername: string | null;
  avatarUrl: string | null;
  avatarSmallUrl: string | null;
  aboutTitle: string | null;
  /** About text split into paragraphs (Markdown source, one per entry). */
  aboutParagraphs: string[];
  currentProject: string | null;
  currentProjectUrl: string | null;
  resumeUrl: string | null;
  seo: SiteSeo;
}

export interface SocialLink {
  network: string;
  label: string;
  url: string;
  /** Icon reference, e.g. `iconify:simple-icons:github`. */
  icon: string | null;
  showInHeader: boolean;
  showInFooter: boolean;
}

export interface Project {
  slug: string;
  title: string;
  url: string | null;
  imageUrl: string | null;
  /** Home-page card image; falls back to imageUrl. */
  coverUrl: string | null;
  isFeatured: boolean;
}

export interface Experience {
  title: string;
  company: string;
  companyUrl: string | null;
  employmentType: string;
  startDate: string;
  endDate: string | null;
  summary: string | null;
}

export interface TechStackItem {
  slug: string;
  name: string;
  /** Icon reference, e.g. `iconify:simple-icons:typescript`. */
  icon: string | null;
}

export interface PostSummary {
  slug: string;
  title: string;
  subtitle: string | null;
  excerpt: string;
  /** ISO timestamp. */
  publishedAt: string;
  readingTimeMin: number | null;
  coverUrl: string | null;
  tags: { slug: string; name: string }[];
}

export interface PostDetail extends PostSummary {
  bodyMd: string;
  status: "draft" | "scheduled" | "published" | "archived";
  archived: boolean;
  cover: {
    url: string;
    alt: string;
    width: number | null;
    height: number | null;
  } | null;
  seoTitle: string | null;
  seoDescription: string | null;
  noindex: boolean;
  canonicalUrl: string | null;
  updatedAt: string | null;
}
