import { expect, test } from "@playwright/test";
import {
  ADMIN,
  deleteExistingReview,
  getProducts,
  loginAndWait,
} from "./helpers";

const COMMENT = `Test e2e reseña`;

test.describe("Reviews", () => {
  test("usuario autenticado puede publicar una reseña con rating", async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const products = await getProducts(request);
    test.skip(products.length === 0, "No hay productos en el catálogo");
    const product = products[0];

    await deleteExistingReview(request, product.id);

    await loginAndWait(page, ADMIN.email, ADMIN.password);
    await page.goto(`/products/${product.slug}`);

    await page
      .getByRole("button", { name: /escribir una reseña/i })
      .click({ timeout: 30_000 });

    await page.locator("#review-title").fill("Excelente producto");
    await page.locator("#review-comment").fill(COMMENT);
    await page.getByRole("button", { name: /publicar/i }).click();

    await expect(page.getByText(COMMENT).first()).toBeVisible({ timeout: 15_000 });
  });

  test("resumen de reseñas visible para visitantes anónimos", async ({
    page,
    request,
  }) => {
    const products = await getProducts(request);
    test.skip(products.length === 0, "No hay productos en el catálogo");
    const product = products[0];

    await page.goto(`/products/${product.slug}`);

    await expect(page.getByText(/\d+\s*reseñas/i).first()).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByRole("button", { name: /escribir una reseña/i })).toBeHidden();
  });
});
