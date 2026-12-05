import { expect, test } from "@playwright/test";
import { installApiMock } from "./support/api-mock";
import { collectCspViolations, expectNoCspViolations } from "./support/csp";

test.describe("setup wizard", () => {
  test("shows the 503 service-unavailable message", async ({ page }) => {
    const violations = await collectCspViolations(page);
    await installApiMock(page, { setupStatus: 503 });
    await page.goto("/setup");

    const alert = page
      .getByRole("alert")
      .filter({ hasText: "No se pudo comprobar el estado" });
    await expect(alert).toContainText("No se pudo comprobar el estado");
    await expect(alert).toContainText(
      "La configuración no está disponible ahora mismo. Vuelve a intentarlo en unos minutos.",
    );
    await expect(alert.getByRole("button", { name: "Reintentar" })).toBeVisible();
    await expectNoCspViolations(violations);
  });

  test("shows the 429 rate-limit message", async ({ page }) => {
    await installApiMock(page, { setupStatus: 429 });
    await page.goto("/setup");

    const alert = page
      .getByRole("alert")
      .filter({ hasText: "No se pudo comprobar el estado" });
    await expect(alert).toContainText(
      "Demasiados intentos. Espera un minuto y vuelve a intentarlo.",
    );
  });
});
