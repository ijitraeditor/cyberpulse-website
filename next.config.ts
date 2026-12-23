import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // The production build type-checks the site only; tests are checked by `npm run typecheck`.
  typescript: { tsconfigPath: "tsconfig.build.json" },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Default is 1mb; image uploads are up to 2 MB plus multipart overhead.
    serverActions: { bodySizeLimit: "3mb" },
    // Hostinger's build sandbox blocks the loopback TCP that Turbopack's child processes
    // use for the Tailwind loader. Node 24.13.1+ falls back to child processes by itself.
    turbopackPluginRuntimeStrategy: "workerThreads",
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
