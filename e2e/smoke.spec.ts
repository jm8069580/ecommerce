import { expect, test } from "@playwright/test";

test.describe("Smoke", () => {
  test("home carga con productos y navegación", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/BasicTech/i);
    await expect(page.locator("header")).toBeVisible();
  });

  test("listado de productos muestra items del catálogo", async ({ page }) => {
    await page.goto("/products");
    await expect(page.getByRole("heading", { name: /todos los productos/i })).toBeVisible();
  });

  test("página de login accesible", async ({ page }) => {
    await page.goto("/login");
    const email = page.locator('input[type="email"]');
    const password = page.locator('input[type="password"]');
    await expect(email).toBeVisible();
    await expect(password).toBeVisible();
  });

  test("páginas informativas del footer cargan", async ({ page }) => {
    const pages: Array<[string, string]> = [
      ["/about", "Sobre Nosotros"],
      ["/contact", "Contacto"],
      ["/faq", "Preguntas Frecuentes"],
      ["/privacy", "Politica de Privacidad"],
      ["/terms", "Terminos y Condiciones"],
      ["/returns", "Devoluciones"],
      ["/shipping", "Envios y Entregas"],
      ["/warranty", "Garantia"],
      ["/cookies", "Politica de Cookies"],
    ];

    for (const [path, heading] of pages) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { level: 1, name: heading }),
        `heading de ${path}`,
      ).toBeVisible();
    }
  });

  test("/help redirige a /faq", async ({ page }) => {
    await page.goto("/help");
    await expect(page).toHaveURL(/\/faq$/, { timeout: 10_000 });
    await expect(
      page.getByRole("heading", { level: 1, name: "Preguntas Frecuentes" }),
    ).toBeVisible();
  });
});
