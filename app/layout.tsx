import type { Metadata } from "next";
import { ThemeProvider } from "next-themes";
import { getProfile } from "@/lib/content";
import { ibm } from "@/public/fonts/fonts";
import "../styles/globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getProfile();
  return {
    metadataBase: new URL("https://miravicson.com"),
    title: seo.summary.title,
    description: seo.summary.description,
    keywords: [
      "Victor Chiagozie Ughonu",
      "Miravicson",
      "Intel Student Ambassador, Nigeria",
      "Full-stack Software Engineer",
      "CTO Bloomers.ng",
    ],
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${ibm.variable} antialiased`}>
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
