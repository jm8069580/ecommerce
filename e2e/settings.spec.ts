import { readFile } from "node:fs/promises";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { API_URL, login } from "./helpers";

const PASSWORD = "Settings123!";

async function registerThrowaway(request: APIRequestContext) {
  const email = `settings-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;
  const res = await request.post(`${API_URL}/auth/register`, {
    data: { name: "Settings Test", email, password: PASSWORD },
  });
  expect(res.ok()).toBeTruthy();
  const data = await res.json();
  return { email, password: PASSWORD, token: data.accessToken as string };
}

async function deleteViaApi(request: APIRequestContext, token: string) {
  await request.delete(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function loginAndOpenSettings(
  page: import("@playwright/test").Page,
  email: string,
  password: string,
) {
  await login(page, email, password);
  await expect(page.locator("input[type='password']")).toBeHidden({ timeout: 15_000 });
  await page.goto("/profile/settings");
  await expect(
    page.getByRole("heading", { name: /configuracion/i }),
  ).toBeVisible({ timeout: 15_000 });
}

test.describe("Settings", () => {
  test("guardar preferencias persiste vía API", async ({ page, request }) => {
    const user = await registerThrowaway(request);
    try {
      await loginAndOpenSettings(page, user.email, user.password);

      const emailSwitch = page.getByRole("switch").first();
      await expect(emailSwitch).toBeChecked();
      await emailSwitch.click();
      await expect(emailSwitch).not.toBeChecked();

      await page.getByRole("button", { name: /guardar cambios/i }).click();
      await expect(page.getByText("Preferencias guardadas correctamente")).toBeVisible({
        timeout: 10_000,
      });

      const meRes = await request.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      expect(meRes.ok()).toBeTruthy();
      const me = await meRes.json();
      expect(me.preferences.emailNotifications).toBe(false);
    } finally {
      await deleteViaApi(request, user.token);
    }
  });

  test("descargar mis datos baja un JSON sin password", async ({ page, request }) => {
    const user = await registerThrowaway(request);
    try {
      await loginAndOpenSettings(page, user.email, user.password);

      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: /^descargar$/i }).click(),
      ]);
      expect(download.suggestedFilename()).toBe("basictech-mis-datos.json");

      const path = await download.path();
      expect(path).toBeTruthy();
      const content = JSON.parse(await readFile(path as string, "utf-8"));
      expect(content.user.email).toBe(user.email);
      expect(content.user).not.toHaveProperty("password");
    } finally {
      await deleteViaApi(request, user.token);
    }
  });

  test("eliminar cuenta desde la UI borra la sesión y el usuario", async ({
    page,
    request,
  }) => {
    const user = await registerThrowaway(request);
    await loginAndOpenSettings(page, user.email, user.password);

    await page.getByRole("button", { name: /^eliminar$/i }).click();
    await page.getByRole("button", { name: /eliminar cuenta/i }).click();

    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("bts_access_token")))
      .toBeNull();

    const loginRes = await request.post(`${API_URL}/auth/login`, {
      data: { email: user.email, password: user.password },
    });
    expect(loginRes.ok()).toBeFalsy();
  });
});
