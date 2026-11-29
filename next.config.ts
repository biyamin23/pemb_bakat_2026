import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser needs to know the data provider (not a secret). Set DATA_PROVIDER only.
  env: { NEXT_PUBLIC_DATA_PROVIDER: process.env.DATA_PROVIDER === "sheets" ? "sheets" : "mock" },
  cacheComponents: true,
  partialPrefetching: true,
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
