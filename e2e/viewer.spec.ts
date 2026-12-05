import { expect, test } from "@playwright/test";
import { installApiMock } from "./support/api-mock";
import { collectCspViolations, expectNoCspViolations } from "./support/csp";
import { GAME_ID } from "./support/fixtures";

/**
 * Native EventSource cannot be produced by `page.route`, so this fake fails the
 * first connection and opens the retry. The viewer must fall back to polling
 * after the error and return to SSE when the stream reopens.
 */
async function installFlakyEventSource(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    class FakeEventSource {
      static count = 0;
      readyState = 0;
      onopen: ((event: Event) => void) | null = null;
      onmessage: ((event: MessageEvent) => void) | null = null;
      onerror: ((event: Event) => void) | null = null;

      constructor(public url: string) {
        const index = FakeEventSource.count++;
        window.setTimeout(() => {
          if (index === 0) {
            this.onerror?.(new Event("error"));
            return;
          }
          this.readyState = 1;
          this.onopen?.(new Event("open"));
        }, 50);
      }

      close() {
        this.readyState = 2;
      }
    }

    (window as unknown as { EventSource: unknown }).EventSource = FakeEventSource;
  });
}

test.describe("live viewer", () => {
  test("falls back to polling when SSE fails and returns to the stream", async ({ page }) => {
    const violations = await collectCspViolations(page);
    await installApiMock(page);
    await installFlakyEventSource(page);

    await page.goto(`/games/${GAME_ID}`);

    await expect(page.getByRole("heading", { level: 1 })).toContainText("Cañeros");
    await expect(page.getByText("Actualizando cada 3 s")).toBeVisible();
    await expect(page.getByText("Actualizando en vivo")).toBeVisible({ timeout: 10_000 });
    await expectNoCspViolations(violations);
  });
});
