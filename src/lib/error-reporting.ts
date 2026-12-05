/**
 * Client error boundaries log locally with the Next.js digest. Remote error
 * reporting is not implemented: this deployment has no telemetry endpoint or
 * collector, so the digest is what support matches against the server logs.
 */
export function errorDigest(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null || !("digest" in error)) {
    return undefined;
  }
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" ? digest : undefined;
}

/** Logs an unhandled boundary error with its digest, without remote reporting. */
export function reportClientError(scope: string, error: unknown): void {
  console.error(`[${scope}] unhandled error`, {
    message: error instanceof Error ? error.message : String(error),
    digest: errorDigest(error),
    error,
  });
}
