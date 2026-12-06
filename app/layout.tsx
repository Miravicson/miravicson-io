import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { getProfile } from "@/lib/content";
import { FEED_LINKS } from "@/lib/feeds/links";
import { ibm, ibmMono } from "@/lib/fonts";
import "../styles/globals.css";

/** Site-wide SEO from `profile.seo` (edited in the CMS). */
export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getProfile();
  const { title, description, type } = seo.summary;
  const baseUrl = seo.baseUrl ?? "https://miravicson.com";
  const keywords =
    typeof seo.keywords === "string"
      ? seo.keywords.split(",").map((k) => k.trim())
      : seo.keywords;

  return {
    metadataBase: new URL(baseUrl),
    title,
    alternates: { types: FEED_LINKS },
    description,
    keywords,
    // Images come from app/opengraph-image.png and app/twitter-image.png.
    openGraph: {
      title,
      description,
      siteName: seo.ogSiteName,
      type: type === "article" ? "article" : "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      site: seo.twitterSite,
      creator: seo.twitterSite,
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${ibm.variable} ${ibmMono.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
