import type { NextConfig } from "next";

// Uploaded media are served from Supabase Storage as signed URLs: hosted projects on *.supabase.co, plus the
// project's own address (a custom domain, or http://127.0.0.1:54321 with a local `supabase start`).
const storagePatterns: NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]> = [
  { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/**" },
];
if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
  const own = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!own.hostname.endsWith(".supabase.co")) {
    storagePatterns.push({
      protocol: own.protocol.replace(":", "") as "http" | "https",
      hostname: own.hostname,
      port: own.port,
      pathname: "/storage/v1/object/**",
    });
  }
}

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: storagePatterns,
    // next/image refuses to optimize from a private address (local Supabase); serve those as they are.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
