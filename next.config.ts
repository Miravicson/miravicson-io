import type { NextConfig } from "next";

// Allow next/image to load files from the Supabase project this build talks
// to (production, or the local stack in development). Only the public bucket
// path is allowed, and the project id is never hard-coded.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;
const supabaseIsLocal =
  supabaseUrl !== null &&
  ["127.0.0.1", "localhost", "[::1]"].includes(supabaseUrl.hostname);

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Keep pre-16.5 prefetch behaviour (dynamic data included in prefetch).
  // TODO: evaluate `true` after the dependency upgrade (see DEPENDENCY_UPGRADE_STATE.md).
  partialPrefetching: false,
  experimental: {
    // Reuse a dynamic page the user already visited for 30s on client
    // navigation (Next's default is 0: refetch on every click). Server Actions
    // that call updateTag clear this cache, so saves still show at once.
    staleTimes: { dynamic: 30 },
  },
  // Tailwind CSS v4 through its Turbopack loader (no PostCSS config needed).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
  images: {
    // The image optimiser refuses loopback addresses by default. Allow them
    // only when the configured Supabase is the local stack (never production).
    dangerouslyAllowLocalIP: supabaseIsLocal,
    remotePatterns: [
      ...(supabaseUrl
        ? [
            {
              protocol: supabaseUrl.protocol.replace(":", "") as
                | "http"
                | "https",
              hostname: supabaseUrl.hostname,
              port: supabaseUrl.port,
              pathname: "/storage/v1/object/public/**",
            },
          ]
        : []),
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "miravicson.com",
        port: "",
        pathname: "/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
