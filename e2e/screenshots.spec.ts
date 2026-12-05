import { expect, test, type Page } from "@playwright/test";
import { installApiMock } from "./support/api-mock";
import { GAME_ID, seedScorerGame, seedToken } from "./support/fixtures";

const VIEWPORTS = [
  { name: "1280x800", width: 1280, height: 800 },
  { name: "390x844", width: 390, height: 844 },
];

async function shot(page: Page, name: string, viewport: string) {
  await page.screenshot({
    path: `test-results/screenshots/${name}-${viewport}.png`,
    fullPage: true,
  });
}

test.describe("visual smoke", () => {
  for (const viewport of VIEWPORTS) {
    test(`portal and scorer at ${viewport.name}`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        locale: "es-MX",
      });
      const page = await context.newPage();
      await seedToken(page);
      await installApiMock(page);

      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (viewport.width >= 1280) {
        const leagueName = page.locator("header").getByText("Liga Metropolitana", { exact: true });
        await expect(leagueName).toBeVisible();
        expect(
          await leagueName.evaluate((element) => element.scrollWidth <= element.clientWidth),
          "the league name must not be truncated at 1280",
        ).toBe(true);
      }
      await shot(page, "portal-home", viewport.name);

      await page.goto(`/games/${GAME_ID}`);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Cañeros");
      await shot(page, "portal-game", viewport.name);

      await page.goto("/score");
      await expect(page.getByRole("link", { name: "Nuevo juego" })).toBeVisible();
      await shot(page, "score-home", viewport.name);

      await seedScorerGame(page);
      await page.goto(`/score/${GAME_ID}/score`);
      await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();
      await shot(page, "score-game", viewport.name);

      await context.close();
    });

    test(`admin at ${viewport.name}`, async ({ browser }) => {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        locale: "es-MX",
      });
      const page = await context.newPage();
      await seedToken(page);
      await installApiMock(page, { role: "org_admin" });

      await page.goto("/admin");
      await expect(page.getByLabel("Buscar texto libre")).toBeVisible();
      await shot(page, "admin", viewport.name);

      await context.close();
    });
  }
});
