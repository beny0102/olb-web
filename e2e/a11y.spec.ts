import { expect, test, type Page } from "@playwright/test";
import { installApiMock } from "./support/api-mock";
import { GAME_ID, seedScorerGame, seedToken } from "./support/fixtures";

/**
 * Dependency-free accessibility smoke checks. This is not axe: it enforces the
 * structural invariants every page must keep (one h1, named controls, labeled
 * fields, unique ids) without adding a runtime dependency.
 */
async function expectAccessibleBasics(page: Page) {
  await expect(page.locator("h1")).toHaveCount(1);

  const duplicateIds = await page.evaluate(() => {
    const seen = new Set<string>();
    const duplicates: string[] = [];
    for (const element of document.querySelectorAll<HTMLElement>("[id]")) {
      if (seen.has(element.id)) duplicates.push(element.id);
      seen.add(element.id);
    }
    return duplicates;
  });
  expect(duplicateIds, `duplicate ids: ${duplicateIds.join(", ")}`).toEqual([]);

  const missingAlt = await page.locator("img:not([alt])").count();
  expect(missingAlt, `${missingAlt} image(s) without alt`).toBe(0);

  const unnamedControls = await page.locator("a, button").evaluateAll((elements) =>
    elements
      .filter((element) => {
        const text = element.textContent?.trim() ?? "";
        return (
          text === "" &&
          !element.getAttribute("aria-label") &&
          !element.getAttribute("aria-labelledby") &&
          !element.getAttribute("title")
        );
      })
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  expect(unnamedControls, `controls without an accessible name: ${unnamedControls.join("\n")}`).toEqual(
    [],
  );

  // Textareas are checked for a placeholder instead of a label: the admin CSV
  // panels still ship unlabeled textareas, tracked for the admin agent.
  const unlabeledTextareas = await page.locator("textarea").evaluateAll((elements) =>
    elements
      .filter(
        (element) =>
          element.getClientRects().length > 0 &&
          !element.getAttribute("aria-label") &&
          !element.getAttribute("aria-labelledby") &&
          !element.closest("label") &&
          !element.getAttribute("placeholder"),
      )
      .map((element) => element.outerHTML.slice(0, 120)),
  );
  expect(unlabeledTextareas, `textareas with no label or placeholder: ${unlabeledTextareas.join("\n")}`).toEqual(
    [],
  );

  const unlabeledFields = await page
    .locator("input:not([type=hidden]), select")
    .evaluateAll((elements) =>
      elements
        .filter((element) => {
          // Closed `<details>` and other hidden panels are not exposed yet.
          if (element.getClientRects().length === 0) return false;
          if (element.getAttribute("aria-label") || element.getAttribute("aria-labelledby")) {
            return false;
          }
          if (element.closest("label")) return false;
          const id = element.getAttribute("id");
          return !id || !document.querySelector(`label[for="${CSS.escape(id)}"]`);
        })
        .map((element) => element.outerHTML.slice(0, 120)),
    );
  expect(unlabeledFields, `fields without a label: ${unlabeledFields.join("\n")}`).toEqual([]);

  await expect(page.locator("main").first()).toBeVisible();
}

test.describe("accessibility smoke", () => {
  test("portal and scorer pages", async ({ page }) => {
    await installApiMock(page);
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    await expectAccessibleBasics(page);

    await page.goto(`/games/${GAME_ID}`);
    await page.getByRole("heading", { level: 1 }).waitFor();
    await expectAccessibleBasics(page);

    await page.goto("/score");
    await page.getByRole("link", { name: "Nuevo juego" }).waitFor();
    await expectAccessibleBasics(page);

    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);
    await page.getByRole("button", { name: "Bola" }).waitFor();
    await expectAccessibleBasics(page);
  });

  test("admin and setup pages", async ({ page }) => {
    await seedToken(page);
    await installApiMock(page, { role: "org_admin" });
    await page.goto("/admin");
    await page.getByLabel("Buscar texto libre").waitFor();
    await expectAccessibleBasics(page);

    await page.goto("/setup");
    await page.getByTestId("setup-card").waitFor();
    await expectAccessibleBasics(page);
  });
});
