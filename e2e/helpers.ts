import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const ADMIN = {
  email: "admin@basictech.com",
  password: "admin123",
};

export const API_URL = process.env.API_URL ?? "http://localhost:3001";

export interface ProductApi {
  id: string;
  slug: string;
  name: string;
  price: number;
}

export async function getProducts(request: APIRequestContext): Promise<ProductApi[]> {
  const res = await request.get(`${API_URL}/products`);
  const data = await res.json();
  return data.products ?? data.items ?? [];
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: /iniciar sesión|ingresar|entrar|login/i }).click();
}

export async function apiLoginAsAdmin(request: APIRequestContext) {
  const res = await request.post(`${API_URL}/auth/login`, {
    data: { email: ADMIN.email, password: ADMIN.password },
  });
  const data = await res.json();
  return data.accessToken as string;
}

export async function deleteExistingReview(request: APIRequestContext, productId: string) {
  const token = await apiLoginAsAdmin(request);
  await request.delete(`${API_URL}/reviews/product/${productId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function addToCartFromDetail(page: Page, product: ProductApi) {
  await page.goto(`/products/${product.slug}`);
  await page.getByRole("button", { name: /agregar al carrito/i }).first().click();
}

// Fase 4: usuario desechable creado por API (registro + /auth/me para el
// id) y eliminado al final de cada test con DELETE /auth/me, que borra en
// cascada direcciones, pedidos y favoritos del usuario.
export interface DisposableUser {
  id: string;
  email: string;
  password: string;
  token: string;
}

let disposableCounter = 0;

export async function registerDisposableUser(
  request: APIRequestContext,
): Promise<DisposableUser> {
  disposableCounter += 1;
  const email = `e2e-${Date.now()}-${disposableCounter}@test.local`;
  const password = "E2ePass123!";
  const res = await request.post(`${API_URL}/auth/register`, {
    data: { name: "E2E User", email, password },
  });
  if (!res.ok()) {
    throw new Error(`registerDisposableUser fallo: ${res.status()} ${await res.text()}`);
  }
  const data = await res.json();
  const token = data.accessToken as string;
  const meRes = await request.get(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const me = await meRes.json();
  return { id: me.id as string, email, password, token };
}

export async function deleteDisposableUser(
  request: APIRequestContext,
  token: string,
) {
  await request.delete(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export interface CreatedAddress {
  id: string;
  label: string;
  [key: string]: unknown;
}

export async function createAddressApi(
  request: APIRequestContext,
  token: string,
  overrides: Partial<Record<string, unknown>> = {},
): Promise<CreatedAddress> {
  const res = await request.post(`${API_URL}/addresses`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      label: "Casa E2E",
      name: "E2E Comprador",
      phone: "6000-0000",
      address: "Calle E2E 123",
      city: "Ciudad de Panama",
      state: "Panama",
      zipCode: "0801",
      isDefault: true,
      ...overrides,
    },
  });
  if (!res.ok()) {
    throw new Error(`createAddressApi fallo: ${res.status()} ${await res.text()}`);
  }
  return (await res.json()) as CreatedAddress;
}

// Login por UI esperando a que la pagina de login desaparezca (sesion ok).
export async function loginAndWait(
  page: Page,
  email: string,
  password: string,
) {
  await login(page, email, password);
  await expect(page.locator('input[type="password"]')).toBeHidden({
    timeout: 15_000,
  });
}
