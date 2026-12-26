import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  // The address of this page holds a single-use token, so only the origin is passed on.
  // Not `no-referrer`: the form would then send `Origin: null`, which Next refuses.
  headers: async () => [
    {
      source: "/:lang(ar|en)/confirm-email",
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
