import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: no server, everything runs in the browser.
  // (cacheComponents / partialPrefetching are not supported with export.)
  output: "export",
  // Emit /how-it-works/index.html so plain static hosts serve pages, not directory listings.
  trailingSlash: true,
  images: { unoptimized: true },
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
