import { afterEach, describe, expect, it, vi } from "vitest";
import { errorDigest, reportClientError } from "@/lib/error-reporting";

describe("error reporting", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the Next.js digest from a server error", () => {
    const error = Object.assign(new Error("Server Components render error"), {
      digest: "1234567890",
    });
    expect(errorDigest(error)).toBe("1234567890");
  });

  it("ignores non-errors and missing digests", () => {
    expect(errorDigest("boom")).toBeUndefined();
    expect(errorDigest(new Error("client"))).toBeUndefined();
  });

  it("logs the digest locally without a remote endpoint", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const error = Object.assign(new Error("boom"), { digest: "abc" });

    reportClientError("score", error);

    expect(log).toHaveBeenCalledWith("[score] unhandled error", {
      message: "boom",
      digest: "abc",
      error,
    });
  });
});
