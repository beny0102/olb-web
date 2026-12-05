import { expect, type Page } from "@playwright/test";

export interface CspViolation {
  page: string;
  directive: string;
  blockedURI: string;
  source: string;
}

/**
 * Records `securitypolicyviolation` events for the life of the page. The
 * listener is installed before any application script runs.
 */
export async function collectCspViolations(page: Page): Promise<CspViolation[]> {
  const violations: CspViolation[] = [];
  await page.addInitScript(() => {
    window.addEventListener("securitypolicyviolation", (event) => {
      const violation = {
        directive: event.violatedDirective,
        blockedURI: event.blockedURI,
        source: `${event.sourceFile}:${event.lineNumber}`,
      };
      console.error(`[csp] ${JSON.stringify(violation)}`);
    });
  });
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (!text.startsWith("[csp] ")) return;
    try {
      const parsed = JSON.parse(text.slice("[csp] ".length)) as Omit<CspViolation, "page">;
      violations.push({ page: page.url(), ...parsed });
    } catch {
      violations.push({
        page: page.url(),
        directive: "unparsed",
        blockedURI: text,
        source: "",
      });
    }
  });
  return violations;
}

export async function expectNoCspViolations(violations: CspViolation[]): Promise<void> {
  expect(
    violations,
    `CSP violations:\n${violations
      .map((v) => `- ${v.page} ${v.directive} blocked ${v.blockedURI} at ${v.source}`)
      .join("\n")}`,
  ).toEqual([]);
}
