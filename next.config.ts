import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  experimental: {
    agentUpgrade: "security",
  },
  // `@olb/contract` is a local `file:../olb-contract` dependency, so the
  // workspace root sits one level above the web app.
  turbopack: {
    root: path.resolve(process.cwd(), ".."),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        // The worker lives at /score/sw.js, whose default max scope is /score/.
        // Allow the exact /score scope so the index page is controlled too.
        source: "/score/sw.js",
        headers: [{ key: "Service-Worker-Allowed", value: "/score" }],
      },
    ];
  },
};

export default nextConfig;
