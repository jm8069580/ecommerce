# Checklist de aceptación — Fase 4 Validación (14/12/2026)

Validación **local e híbrida**: todo el flujo se verificó sin credenciales
reales de terceros (webhook firmado sintéticamente, correo capturado en
Mailpit, Stripe Checkout simulado a nivel de red en el e2e de frontend).
Los pasos con claves reales quedan documentados al final como **pendiente
manual opcional**; no requieren código nuevo, solo completar `.env` locales.

## Cómo reproducir el entorno

```bash
# En basictech-api: PostgreSQL :5490 + Mailpit :1025/:8025
docker compose up -d
cp .env.example .env   # SMTP_HOST=localhost, SMTP_PORT=1025 (Mailpit)

# Backend (puerto 3001) y frontend (puerto 3000), en terminales separadas
cd basictech-api && npm run start:dev
cd ecommerce && npm run dev

# E2E de API (requiere DB + Mailpit arriba)
cd basictech-api && npm run test:e2e

# E2E de navegador (levanta o reutiliza ambos servers;
# DISABLE_THROTTLING=true solo para la corrida local de e2e)
cd ecommerce && DISABLE_THROTTLING=true npx playwright test
```

## Flujos aceptados (evidencia automática)

| Flujo | Evidencia | Resultado |
|---|---|---|
| Registro/login, rutas protegidas, refresh, baja de cuenta | `e2e/auth.spec.ts`, e2e API `test/app.e2e-spec.ts` | ✅ |
| Home, listado/producto, páginas informativas | `e2e/smoke.spec.ts` (Chromium, móvil y Firefox) | ✅ |
| Carrito, favoritos, cupones | `e2e/wishlist.spec.ts`, `e2e/coupons.spec.ts`, wizard de checkout | ✅ |
| **Checkout completo** dirección → pago → confirmar → success (carrito limpio) | `e2e/checkout.spec.ts` (POST `/checkout` interceptado; guarda sin sesión y carrito vacío incluidas) | ✅ |
| **Pago → webhook → orden PROCESSING + stock + dirección + email** | `basictech-api/test/checkout-webhook.e2e-spec.ts`: firma válida crea la orden real en BD y el correo se verifica en Mailpit (`:8025`); **sin firma 400**, **payload manipulado 400** sin crear orden ni tocar stock; **reenvío del mismo evento no duplica** orden ni descuento (idempotencia: guard en `WebhookService` + índice único `orders.stripeSessionId`); guardas `POST /checkout` 401/400 | ✅ |
| Direcciones: crear (formulario + provincia), listar, eliminar con confirmación | `e2e/addresses.spec.ts` | ✅ |
| Panel admin: dashboard, pedidos/productos/pagos; guardas cliente/anonimo fuera de `/admin` | `e2e/admin.spec.ts` | ✅ |
| Preferencias de cuenta persisten vía API; descargar datos; eliminar cuenta desde UI | `e2e/settings.spec.ts` (incluye corrección de una race: un fetch tardío de `/auth/me` revertía el toggle en Ajustes) | ✅ |
| Reseñas: publicar con rating y resumen anónimo | `e2e/reviews.spec.ts` | ✅ |
| Subida de imágenes: puerta de acceso sin credenciales (sin token 401, cliente 403) | e2e API de upload; lógica de subida cubierta por `upload.service.spec.ts` (mock) | ✅ (en vivo: ver pendiente) |
| **Accesibilidad**: axe en `/`, `/login`, `/register`, `/products`, `/faq` | `e2e/accessibility.spec.ts` — **0 violaciones** en desktop y en móvil | ✅ |
| **Navegadores/viewports**: Chromium desktop, Pixel 7 (suite completa), Firefox (smoke) | proyectos `chromium`, `mobile-chrome`, `firefox-smoke` en `playwright.config.ts` | ✅ (WebKit pendiente) |

### Hallazgos de accesibilidad corregidos en esta fase

- Botón ojo de contraseña sin nombre (`LoginForm`): `aria-label` dinámico.
- Placeholder pre-hidratación de `ThemeToggle` sin nombre: `aria-label`.
- Botones icono de direcciones sin nombre: `aria-label` en editar/eliminar.
- Select de ordenamiento sin nombre (`SortSelect`): `aria-label`.
- Inputs de precio sin label (`PriceFilter`): `aria-label` mínimo/máximo.
- Contraste del stock/descuentos (`text-green-600` → `green-700`, AA).
- Landmarks: `role="region"` en `TopBar`; `<main>` + `h1` sr-only en layout auth; `h1` sr-only en home; `h2` sr-only en `ProductGrid` (en móvil el `h2` de Filtros no renderiza y había salto `h1→h3`).

## Gates (14/12/2026)

- basictech-api: `format:check`, `lint:check`, `typecheck`, `test:cov` (**144 unitarias**, cobertura services 95,37/83,54/96,82/96), `test:e2e` (**20 e2e API**), `build`, `npm audit --audit-level=high` (0 altas/críticas).
- ecommerce: `lint` (0 errores; 3 warnings preexistentes), `typecheck`, `test:cov` (**47 unitarias**, sin cambio), `build`, auditoría high (0 vulnerabilidades). Playwright: 30 casos en Chromium y en móvil (Pixel 7) + 5 smoke en Firefox.

## Pendiente manual opcional (con credenciales reales)

Ningún secreto debe pegarse en el chat ni commitearse: se cargan solo en
los `.env` locales (no versionados).

### Stripe en modo test (reemplaza la firma sintética)

1. Crear claves *test* en el dashboard de Stripe y ponerlas en
   `basictech-api/.env`: `STRIPE_SECRET_KEY=sk_test_...`.
2. Instalar Stripe CLI y reenviar eventos a la API local:
   `stripe listen --forward-to localhost:3001/webhook/stripe`
   (imprime un `whsec_...`): ponerlo en `STRIPE_WEBHOOK_SECRET` del `.env`
   y reiniciar el backend.
3. Comprar desde la tienda con la tarjeta de prueba `4242 4242 4242 4242`
   (cualquier fecha futura y CVC).
4. Verificar: redirección a `/checkout/success`, orden `BT-...` creada
   (BD **y** `/profile/orders`), stock descontado, correo de confirmación
   en Mailpit (`http://localhost:8025`), y que reenviar el evento desde
   el dashboard de Stripe no duplica la orden.

### Cloudinary de prueba (reemplaza el mock)

1. Completar `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y
   `CLOUDINARY_API_SECRET` en `basictech-api/.env`; reiniciar el backend.
2. Como admin, crear un producto en `/admin/products/new` subiendo una
   imagen JPG/PNG/WebP ≤ 5 MB.
3. Verificar: la imagen se guarda en Cloudinary (carpeta
   `CLOUDINARY_FOLDER`), se muestra en catálogo/detalle, y borrar el
   producto/archivo la elimina también en Cloudinary.

### SMTP real (opcional, solo para producción)

Reemplazar `SMTP_HOST/PORT/USER/PASS` por un proveedor real (Resend, SES,
etc.). Sin cambios de código: `EmailService` ya usa nodemailer estándar.
