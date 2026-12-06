import type { NextConfig } from "next";

const backendOrigin = process.env.BACKEND_URL ?? "http://backend:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  env: {
    NEXT_PUBLIC_NEON_AUTH_URL:
      process.env.NEXT_PUBLIC_NEON_AUTH_URL ??
      process.env.NEON_AUTH_BASE_URL ??
      "",
  },
  async rewrites() {
    return [
      {
        source: "/api/demo/:path*",
        destination: `${backendOrigin}/demo/:path*`,
      },
      {
        source: "/api/protected/:path*",
        destination: `${backendOrigin}/:path*`,
      },
    ];
  },
};

export default nextConfig;
