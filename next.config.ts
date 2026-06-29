import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse", "@prisma/client", "prisma", "pg"],
  // Allow Cursor port-forward / LAN access during dev (Next.js 15 blocks other origins by default)
  allowedDevOrigins: ["127.0.0.1", "localhost", "*.cursor.sh", "*.cursor.com"],
};

export default nextConfig;
