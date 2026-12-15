import { expect, test } from "@playwright/test";
import {
  deleteDisposableUser,
  loginAndWait,
  registerDisposableUser,
} from "./helpers";

test.describe("Direcciones (Fase 4)", () => {
  test("crear, ver y eliminar una direccion desde la UI", async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const user = await registerDisposableUser(request);
    try {
      await loginAndWait(page, user.email, user.password);

      await page.goto("/profile/addresses");
      await expect(
        page.getByText(/no tienes direcciones guardadas/i),
      ).toBeVisible({ timeout: 15_000 });

      await page.getByRole("link", { name: /nueva direccion/i }).click();
      await expect(page).toHaveURL(/\/profile\/addresses\/new$/, {
        timeout: 15_000,
      });

      await page.getByLabel(/etiqueta/i).fill("Casa E2E");
      await page.getByLabel(/nombre completo/i).fill("E2E Comprador");
      await page.getByLabel(/tel/i).fill("6000-0000");
      await page.getByLabel("Direccion", { exact: true }).fill("Calle E2E 123");
      await page.getByLabel(/ciudad/i).fill("Ciudad de Panama");
      await page.getByRole("combobox").first().click();
      await page
        .getByRole("option", { name: "Panama", exact: true })
        .click();
      await page.getByLabel(/codigo postal/i).fill("0801");

      await page
        .getByRole("button", { name: /guardar direccion/i })
        .click();

      await expect(page).toHaveURL(/\/profile\/addresses$/, {
        timeout: 15_000,
      });
      await expect(page.getByText("Casa E2E")).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(/Calle E2E 123/)).toBeVisible();
      await expect(page.getByText(/Ciudad de Panama, Panama 0801/)).toBeVisible();

      // Eliminar con confirmacion (AlertDialog).
      await page
        .getByRole("button", { name: /eliminar direccion/i })
        .click();
      await page.getByRole("button", { name: "Eliminar", exact: true }).click();

      await expect(
        page.getByText(/no tienes direcciones guardadas/i),
      ).toBeVisible({ timeout: 15_000 });
    } finally {
      await deleteDisposableUser(request, user.token);
    }
  });
});
