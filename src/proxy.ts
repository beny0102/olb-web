import { NextResponse, type NextRequest } from "next/server";

function configuredOrigins(): string[] {
  const values = [process.env.NEXT_PUBLIC_API_URL, process.env.API_URL]
    .map((value) => value?.trim())
    .filter((value): value is string => Boolean(value));
  const origins = new Set<string>();
  for (const value of values) {
    try {
      origins.add(new URL(value).origin);
    } catch {
      // Ignore malformed configuration; the default below keeps the API usable.
    }
  }
  if (origins.size === 0) origins.add("http://localhost:3001");
  return [...origins];
}

function contentSecurityPolicy(nonce: string): string {
  const connect = configuredOrigins().flatMap((origin) => [
    origin,
    origin.replace(/^http/, "ws"),
  ]);
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    `connect-src 'self' ${[...new Set(connect)].join(" ")}`,
    "font-src 'self'",
    "img-src 'self' data: blob:",
    "manifest-src 'self'",
    "media-src 'self'",
    // @olb/contract compiles Ajv JSON Schema validators at runtime with
    // `new Function`, so `'unsafe-eval'` is required until the contract ships
    // precompiled standalone validators.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'unsafe-eval'`,
    // Next's own style tags carry the nonce, but a third-party canvas sets an
    // inline style attribute, which a nonce cannot cover.
    "style-src 'self' 'unsafe-inline'",
    "worker-src 'self' blob:",
  ].join("; ");
}

/**
 * AUD-SEC-09: every document gets a fresh nonce, and the enforced policy is
 * set on both the request (so Next stamps its scripts and styles) and the
 * response. Static assets are excluded from the matcher because they do not
 * render a document and must stay cacheable.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = contentSecurityPolicy(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
