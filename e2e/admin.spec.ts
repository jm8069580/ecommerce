import { expect, test } from "@playwright/test";
import {
  ADMIN,
  deleteDisposableUser,
  loginAndWait,
  registerDisposableUser,
} from "./helpers";

test.describe("Admin (Fase 4)", () => {
  test("dashboard carga para admin con stats y pedidos recientes", async ({
    page,
  }) => {
    await loginAndWait(page, ADMIN.email, ADMIN.password);
    await page.goto("/admin");

    await expect(
      page.getByRole("heading", { level: 1, name: "Dashboard" }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Ingresos Totales")).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page.getByText("Pedidos Recientes", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Resumen de Pedidos", { exact: true }),
    ).toBeVisible();
  });

  test("secciones admin pedidos, productos y pagos cargan", async ({ page }) => {
    await loginAndWait(page, ADMIN.email, ADMIN.password);

    const sections: Array<[string, string]> = [
      ["/admin/orders", "Pedidos"],
      ["/admin/products", "Productos"],
      ["/admin/payments", "Pagos"],
    ];
    for (const [path, heading] of sections) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { level: 1, name: heading }),
        `heading de ${path}`,
      ).toBeVisible({ timeout: 15_000 });
    }
  });

  test("un cliente no-admin es redirigido a home desde /admin", async ({
    page,
    request,
  }) => {
    const user = await registerDisposableUser(request);
    try {
      await loginAndWait(page, user.email, user.password);
      await page.goto("/admin");
      await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
      await expect(
        page.getByRole("heading", { level: 1, name: "Dashboard" }),
      ).toBeHidden();
    } finally {
      await deleteDisposableUser(request, user.token);
    }
  });

  test("un anonimo es redirigido a home desde /admin", async ({ page }) => {
    await page.context().clearCookies();
    await page.addInitScript(() => localStorage.clear());
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
  });
});
