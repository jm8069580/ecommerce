import { expect, test } from "@playwright/test";
import {
  addToCartFromDetail,
  createAddressApi,
  deleteDisposableUser,
  getProducts,
  loginAndWait,
  registerDisposableUser,
} from "./helpers";

// Nota Fase 4: la sesion de Stripe real requiere claves de prueba (ver
// docs/CHECKLIST-ACEPTACION.md). Este spec valida todo el wizard del
// frontend (direccion -> pago -> confirmar) interceptando solo el POST
// /checkout y simulando la redireccion de vuelta de Stripe; la creacion
// real de la orden via webhook firmado se valida en el e2e de API
// (basictech-api/test/checkout-webhook.e2e-spec.ts).
test.describe("Checkout (Fase 4)", () => {
  test("sin sesion, /checkout redirige a login", async ({ page }) => {
    await page.context().clearCookies();
    await page.addInitScript(() => localStorage.clear());
    await page.goto("/checkout");
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
  });

  test("con sesion y carrito vacio muestra estado vacio", async ({
    page,
    request,
  }) => {
    const user = await registerDisposableUser(request);
    try {
      await loginAndWait(page, user.email, user.password);
      await page.goto("/checkout");
      await expect(
        page.getByRole("heading", { level: 1, name: /carrito esta vacio/i }),
      ).toBeVisible({ timeout: 15_000 });
    } finally {
      await deleteDisposableUser(request, user.token);
    }
  });

  test("wizard completo: direccion, pago y confirmacion redirigen a success y limpian el carrito", async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000);
    const user = await registerDisposableUser(request);
    try {
      const address = await createAddressApi(request, user.token, {
        label: "Casa E2E Checkout",
      });
      await loginAndWait(page, user.email, user.password);

      const products = await getProducts(request);
      expect(products.length).toBeGreaterThan(0);
      const product = products[0];
      await addToCartFromDetail(page, product);

      // Holder en objeto: el callback de page.route asigna fuera del
      // alcance del analisis de flujo de TS (evita el narrowing a null).
      const captured: {
        payload: {
          items: Array<{ id: string; quantity: number }>;
          customerEmail?: string;
          shippingAddressId?: string;
        } | null;
      } = { payload: null };
      await page.route(/\/checkout$/, async (route) => {
        if (route.request().method() !== "POST") {
          await route.continue();
          return;
        }
        captured.payload = route
          .request()
          .postDataJSON() as NonNullable<typeof captured.payload>;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            url: "/checkout/success?session_id=cs_test_e2e",
            sessionId: "cs_test_e2e",
          }),
        });
      });

      await page.goto("/checkout");
      await expect(
        page.getByRole("heading", { level: 1, name: "Checkout" }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText("Casa E2E Checkout")).toBeVisible({
        timeout: 15_000,
      });

      // Paso 1 -> 2: metodo de pago.
      await page.getByRole("button", { name: "Continuar", exact: true }).click();
      await expect(page.getByText(/Pago seguro con Stripe/)).toBeVisible({
        timeout: 15_000,
      });

      // Paso 2 -> 3: confirmar pedido.
      await page.getByRole("button", { name: "Continuar", exact: true }).click();
      await expect(
        page.getByRole("heading", { name: "Confirmar Pedido" }),
      ).toBeVisible({ timeout: 15_000 });
      await expect(page.getByText(/Pago con tarjeta via Stripe/)).toBeVisible();

      await page
        .getByRole("button", { name: /confirmar y pagar/i })
        .click();

      await expect(page).toHaveURL(/\/checkout\/success\?session_id=cs_test_e2e/, {
        timeout: 15_000,
      });
      await expect(page.getByText("Pago exitoso")).toBeVisible({
        timeout: 15_000,
      });

      expect(captured.payload).not.toBeNull();
      expect(captured.payload?.items).toHaveLength(1);
      expect(captured.payload?.items[0].id).toBe(product.id);
      expect(captured.payload?.items[0].quantity).toBe(1);
      expect(captured.payload?.customerEmail).toBe(user.email);
      expect(captured.payload?.shippingAddressId).toBe(address.id);

      // La pagina de success limpia el carrito en un efecto post-hydration:
      // se espera (poll) a que la persistencia refleje el carrito vacio.
      await expect
        .poll(
          async () => {
            const raw = await page.evaluate(() =>
              localStorage.getItem("basictech-cart"),
            );
            return raw ? JSON.parse(raw).state.items : null;
          },
          { timeout: 10_000 },
        )
        .toEqual([]);
    } finally {
      await deleteDisposableUser(request, user.token);
    }
  });
});
