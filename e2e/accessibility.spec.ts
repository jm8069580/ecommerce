import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Fase 4: auditoria de accesibilidad automatizada (axe-core) sobre las
// pantallas criticas. Meta: cero violaciones (cualquier impacto).
// Hallazgos corregidos al introducir este spec: nombre accesible en el
// toggle de contrasena (LoginForm) y en el select de ordenamiento
// (SortSelect), labels en los inputs de precio (PriceFilter), contraste
// del stock (green-600 -> green-700), landmark region en el TopBar,
// <main> + h1 en el layout de auth y h1 en home.
const PAGES = ["/", "/login", "/register", "/products", "/faq"];

test.describe("Accesibilidad (axe)", () => {
  for (const path of PAGES) {
    test(`sin violaciones axe en ${path}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.goto(path);
      await page.waitForLoadState("networkidle").catch(() => undefined);
      // En el listado, esperar a que el catalogo real este renderizado
      // (las tarjetas se cargan por API tras el primer paint).
      if (path === "/products") {
        await expect(page.getByText(/disponibles/).first()).toBeVisible({
          timeout: 20_000,
        });
      }

      const results = await new AxeBuilder({ page }).analyze();
      if (results.violations.length > 0) {
        const detail = results.violations
          .map(
            (v) =>
              `${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes
                .map((n) => n.target.join(" "))
                .join(", ")}`,
          )
          .join("\n");
        throw new Error(`Violaciones axe en ${path}:\n${detail}`);
      }
      expect(results.violations).toEqual([]);
    });
  }
});
