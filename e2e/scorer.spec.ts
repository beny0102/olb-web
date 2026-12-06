import { expect, test } from "@playwright/test";

declare global {
  interface Window {
    __scoreSwCalls?: Array<{ path: string; scope?: string }>;
  }
}
import { BROWSER_API_ORIGIN, installApiMock } from "./support/api-mock";
import { collectCspViolations, expectNoCspViolations } from "./support/csp";
import {
  AWAY,
  GAME_ID,
  HOME,
  seedScorerGame,
  seedToken,
} from "./support/fixtures";

test.describe("scorer", () => {
  test("signs in and opens a started game", async ({ page }) => {
    const violations = await collectCspViolations(page);
    await installApiMock(page);

    await page.goto("/score");
    await expect(page.getByRole("heading", { name: "Entrar a la liga" })).toBeVisible();
    await page.getByLabel("Correo").fill("anotador@olb.test");
    await page.getByLabel("Contraseña").fill("correct-password");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page.getByRole("link", { name: "Nuevo juego" })).toBeVisible();
    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);

    await expect(page.getByRole("heading", { level: 1 })).toContainText(`${AWAY} @ ${HOME}`);
    await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Strike" })).toBeVisible();
    await expectNoCspViolations(violations);
  });

  test("an expired session returns to login and keeps local games", async ({ page }) => {
    await installApiMock(page);
    await page.goto("/score");
    await page.getByLabel("Correo").fill("anotador@olb.test");
    await page.getByLabel("Contraseña").fill("correct-password");
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page.getByRole("link", { name: "Nuevo juego" })).toBeVisible();

    await seedScorerGame(page);
    await page.reload();
    await expect(page.getByText(`${AWAY} @ ${HOME}`)).toBeVisible();

    // Expire the session only on the next load: the login form must return
    // while the game stored in IndexedDB stays on this device.
    await page.route(`${BROWSER_API_ORIGIN}/auth/me`, async (route) => {
      if (route.request().method() === "OPTIONS") {
        await route.fallback();
        return;
      }
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify({ message: "Unauthorized" }),
      });
    });
    await page.reload();

    await expect(
      page.getByRole("heading", { name: "Entrar a la liga" }),
    ).toBeVisible();
    await expect(page.getByText(`${AWAY} @ ${HOME}`)).toBeVisible();
    expect(
      await page.evaluate(() => localStorage.getItem("olb.admin.token")),
    ).toBeNull();
  });

  test("a second tab of the same game is read-only", async ({ page, context }) => {
    await installApiMock(page);
    await page.goto("/score");
    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);
    await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();

    const second = await context.newPage();
    await installApiMock(second);
    await second.goto(`/score/${GAME_ID}/score`);

    await expect(
      second.getByText("Otra pestaña está anotando este juego. Esta pestaña es de solo lectura."),
    ).toBeVisible();
    await expect(second.getByRole("button", { name: "Bola" })).toHaveCount(0);
    await second.close();
  });

  test("going from setup to scoring keeps the same tab writable", async ({ page }) => {
    await installApiMock(page);
    await page.goto("/score");
    await seedScorerGame(page);

    await page.goto(`/score/${GAME_ID}`);
    await page.getByRole("link", { name: "Ir a anotar" }).click();

    await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();
    await expect(
      page.getByText("Otra pestaña está anotando este juego. Esta pestaña es de solo lectura."),
    ).toHaveCount(0);
  });

  test("opening a final local game does not ask the API for it", async ({ page }) => {
    await installApiMock(page);
    const reads: string[] = [];
    page.on("request", (request) => {
      if (
        request.method() === "GET" &&
        request.url() === `${BROWSER_API_ORIGIN}/games/${GAME_ID}`
      ) {
        reads.push(request.url());
      }
    });

    await page.goto("/score");
    await seedScorerGame(page, { final: true });
    await page.goto(`/score/${GAME_ID}/score`);

    await expect(page.getByRole("link", { name: "Ver en el visor" })).toHaveAttribute(
      "href",
      `/games/${GAME_ID}`,
    );
    expect(reads).toEqual([]);
  });

  test("a 409 rejection shows the failed-events panel with export and discard", async ({ page }) => {
    await installApiMock(page, { appendStatus: 409 });
    await page.goto("/score");
    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);
    await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();

    await page.getByRole("button", { name: "Bola" }).click();
    await page.getByRole("button", { name: "Sincronizar" }).click();

    await expect(
      page.getByRole("heading", { name: "1 jugada rechazada por el servidor" }),
    ).toBeVisible();
    await expect(page.getByText("Jugada #3")).toBeVisible();
    await expect(page.getByText("La jugada pertenece a otro juego o quedó fuera de la ventana.")).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Exportar para soporte" }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe(`olb-${GAME_ID}-soporte.json`);
    await expect(page.getByRole("status").filter({ hasText: "Juego exportado." })).toBeVisible();

    await page.getByRole("button", { name: "Descartar" }).click();
    await page.getByRole("button", { name: "Sí, descartar" }).click();
    // The panel unmounts with its last failed entry, so the confirmation
    // message goes with it; assert the durable outcome instead.
    await expect(
      page.getByRole("heading", { name: "1 jugada rechazada por el servidor" }),
    ).toHaveCount(0);
  });

  test("retrying a transient failed event syncs it", async ({ page }) => {
    await installApiMock(page, { appendStatus: 409 });
    await page.goto("/score");
    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);
    await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();

    await page.getByRole("button", { name: "Bola" }).click();
    await page.getByRole("button", { name: "Sincronizar" }).click();
    await expect(
      page.getByRole("heading", { name: "1 jugada rechazada por el servidor" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Reintentar ahora" }).click();
    await expect(
      page.getByRole("heading", { name: "1 jugada rechazada por el servidor" }),
    ).toHaveCount(0);
    await expect(page.getByText(/^Al día ·/)).toBeVisible();
  });

  test("logout with an unsynced event opens the guard dialog", async ({ page }) => {
    await installApiMock(page, { appendStatus: 500 });
    await seedToken(page);
    await page.goto("/score");
    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);
    await expect(page.getByRole("button", { name: "Bola" })).toBeVisible();

    // Create the pending event after mount, so the sync-on-mount effect cannot
    // race the logout guard.
    await page.getByRole("button", { name: "Bola" }).click();
    await page.getByRole("button", { name: "Salir" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Cerrar sesión con datos offline" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Sincronizar ahora" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Exportar" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Borrar datos y salir" })).toBeVisible();
    await dialog.getByRole("button", { name: "Cancelar" }).click();
    await expect(dialog).toBeHidden();
  });

  test("warns when the browser denies persistent storage", async ({ page }) => {
    await page.addInitScript(() => {
      const storage = navigator.storage;
      Object.defineProperty(navigator, "storage", {
        configurable: true,
        value: Object.assign(Object.create(storage), {
          persisted: () => Promise.resolve(false),
          persist: () => Promise.resolve(false),
          estimate: () => Promise.resolve({ usage: 1024, quota: 1024 * 1024 * 1024 }),
        }),
      });
    });
    await installApiMock(page);
    await page.goto("/score");
    await seedScorerGame(page);
    await page.goto(`/score/${GAME_ID}/score`);

    await expect(
      page.getByRole("status").filter({
        hasText:
          "El navegador no garantizó el almacenamiento persistente. Exporta tus juegos con regularidad para no perderlos.",
      }),
    ).toBeVisible();
  });

  test("registers the score worker and shows the update prompt", async ({ page }) => {
    await page.addInitScript(() => {
      const registration = {
        waiting: { postMessage: () => undefined },
        installing: null,
        addEventListener: () => undefined,
      };
      const calls: Array<{ path: string; scope?: string }> = [];
      const container = {
        controller: { postMessage: () => undefined },
        ready: Promise.resolve(registration),
        register: (path: string, options?: { scope?: string }) => {
          calls.push({ path, scope: options?.scope });
          return Promise.resolve(registration);
        },
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      };
      Object.defineProperty(window, "__scoreSwCalls", { value: calls });
      Object.defineProperty(navigator, "serviceWorker", {
        configurable: true,
        value: container,
      });
    });
    await installApiMock(page);
    await page.goto("/score");

    await expect
      .poll(() => page.evaluate(() => window.__scoreSwCalls))
      .toEqual([{ path: "/score/sw.js", scope: "/score" }]);

    // The real worker registration cannot be exercised here because the app
    // origin serves the real worker; drive the status component's event path.
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent("olb-score-sw", { detail: { state: "update-ready" } }),
      );
    });
    await expect(page.getByText("Actualización disponible")).toBeVisible();
    await expect(page.getByRole("button", { name: "Actualizar" })).toBeVisible();
  });
});
