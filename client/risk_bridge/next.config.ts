import type { NextConfig } from "next";

const backendOrigin = process.env.BACKEND_URL ?? "http://backend:8000";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
