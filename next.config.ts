import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Opt in when macOS file events are unavailable in a restricted development session.
  ...(process.env.WATCHPACK_POLLING === "1000" ? { watchOptions: { pollIntervalMs: 1000 } } : {}),
  // PGlite (local dev database) ships WASM that must be loaded from node_modules, not bundled.
  serverExternalPackages: ["@electric-sql/pglite", "@electric-sql/pglite-pgvector"],
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
