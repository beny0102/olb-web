import { expect, test } from "@playwright/test";
import { installApiMock } from "./support/api-mock";
import { collectCspViolations, expectNoCspViolations } from "./support/csp";
import { GAME_ID, seedScorerGame, seedToken } from "./support/fixtures";

test.describe("enforced Content-Security-Policy", () => {
  test("portal pages have no violations and send an enforced policy", async ({ page }) => {
    const violations = await collectCspViolations(page);
    await installApiMock(page);

    for (const path of ["/", `/games/${GAME_ID}`]) {
      const response = await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(response, `no document response for ${path}`).not.toBeNull();
      const headers = response!.headers();
      expect(headers["content-security-policy"], `missing CSP on ${path}`).toBeTruthy();
      expect(headers["content-security-policy-report-only"]).toBeUndefined();
    }

    await expectNoCspViolations(violations);
  });

  test("scorer pages have no violations", async ({ page }) => {
    const violations = await collectCspViolations(page);
    await installApiMock(page);
    await page.goto("/score");
    await expect(page.getByRole("link", { name: "Nuevo juego" })).toBeVisible();
    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);
    await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();
    await expectNoCspViolations(violations);
  });

  test("admin page has no violations", async ({ page }) => {
    const violations = await collectCspViolations(page);
    await seedToken(page);
    await installApiMock(page, { role: "org_admin" });
    await page.goto("/admin");
    await expect(page.getByLabel("Buscar texto libre")).toBeVisible();
    await expectNoCspViolations(violations);
  });
});
