import { expect, test } from "@playwright/test";
import { installApiMock } from "./support/api-mock";
import { collectCspViolations, expectNoCspViolations } from "./support/csp";
import { seedToken, USER } from "./support/fixtures";

test.describe("admin", () => {
  test("searches free text and redacts a field after confirmation", async ({ page }) => {
    const violations = await collectCspViolations(page);
    await installApiMock(page, { role: "org_admin" });
    await seedToken(page);

    await page.goto("/admin");

    await expect(page.getByText(USER.email).first()).toBeVisible();
    const search = page.getByLabel("Buscar texto libre");
    await search.fill("Juan");
    await page.getByRole("button", { name: "Buscar", exact: true }).click();

    await expect(page.getByText("Juan Pérez", { exact: false }).first()).toBeVisible();
    await page.getByRole("button", { name: "Redactar campo" }).first().click();

    await page.getByLabel("Motivo de la redacción").fill("Dato personal a petición del jugador");
    // The hit row keeps its own button; the panel action is the second one.
    const openConfirm = page.getByRole("button", { name: "Redactar campo" }).nth(1);
    await openConfirm.click();

    const dialog = page.getByRole("alertdialog");
    const confirm = dialog.getByRole("button", { name: "Redactar permanentemente" });
    const cancel = dialog.getByRole("button", { name: "Cancelar" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Redactar texto de forma permanente" })).toBeVisible();

    // Focus starts on the last action, Tab wraps inside the dialog, and
    // Escape cancels and returns focus to the button that opened it.
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(confirm).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(openConfirm).toBeFocused();

    await openConfirm.click();
    await expect(dialog).toBeVisible();
    await confirm.click();

    await expect(
      page.getByRole("status").filter({ hasText: "Campo redactado de forma permanente." }),
    ).toBeVisible();
    await expectNoCspViolations(violations);
  });
});
