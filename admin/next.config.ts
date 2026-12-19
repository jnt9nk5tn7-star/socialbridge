import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The admin reads the app's SQL migrations from ../supabase/migrations when
  // it provisions or upgrades a dedicated instance.
  outputFileTracingRoot: path.join(import.meta.dirname, ".."),
  outputFileTracingIncludes: {
    "/api/cron/jobs": ["../supabase/migrations/*.sql"],
  },
  serverExternalPackages: ["postgres"],
};

export default nextConfig;
