import path from "node:path";
import type { NextConfig } from "next";

function apiOrigin(): string {
  const configured =
    process.env.NEXT_PUBLIC_API_URL?.trim() ||
    process.env.API_URL?.trim() ||
    "http://localhost:3001";
  try {
    return new URL(configured).origin;
  } catch {
    return "http://localhost:3001";
  }
}

const origin = apiOrigin();
const websocketOrigin = origin.replace(/^http/, "ws");
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  `connect-src 'self' ${origin} ${websocketOrigin}`,
  "font-src 'self'",
  "img-src 'self' data: blob:",
  "manifest-src 'self'",
  "media-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "worker-src 'self' blob:",
].join("; ");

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
          { key: "Content-Security-Policy-Report-Only", value: contentSecurityPolicy },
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
