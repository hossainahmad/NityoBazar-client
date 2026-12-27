import type { NextConfig } from "next";

/**
 * The browser always talks to the API through this Next.js app at `/api/*`.
 * Next rewrites those requests to the Express server (`API_ORIGIN`), which keeps
 * authentication cookies first-party and removes cross-origin friction in
 * production. `API_ORIGIN` is read at build time, so it must be set in the
 * deployment environment before `next build` (Vercel project env).
 */
const apiOrigin = (process.env.API_ORIGIN ?? "http://localhost:4000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    remotePatterns: [
      // Cloudinary — product, store and profile images (Phase 3+)
      { protocol: "https", hostname: "res.cloudinary.com" },
      // Curated demo/seed imagery only
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiOrigin}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
