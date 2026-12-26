import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // The address of these pages holds a single-use token, so only the origin is passed on.
  // Not `no-referrer`: the form would then send `Origin: null`, which Next refuses.
  headers: async () => [
    {
      source: "/:lang(ar|en)/:page(confirm-email|reset-password)",
      headers: [{ key: "Referrer-Policy", value: "strict-origin" }],
    },
  ],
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
