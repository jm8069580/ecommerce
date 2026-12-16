# PRD: BasicTechShop

## 1. Resumen Ejecutivo

**BasicTechShop** es una plataforma e-commerce especializada en productos de computación (hardware, periféricos y componentes) para el mercado de Panamá. El sistema permite a los usuarios navegar, filtrar y comprar productos (checkout con Stripe), mientras que los administradores gestionan el inventario, usuarios, pedidos y la configuración de la tienda.

| Aspecto | Detalle |
|---------|---------|
| **Tipo** | E-commerce B2C |
| **Mercado** | Productos de computación (Panamá, moneda USD) |
| **Plataforma** | Web (responsive) |
| **Estado actual** | Implementado end-to-end: frontend Next.js + backend NestJS independiente, sin datos mock en producción |
| **Calidad** | Plan de Calidad (ISO/IEC 25010): Fases 1–5 cerradas; Fase 6 (despliegue) pendiente — ver [PLAN-CALIDAD.md](./PLAN-CALIDAD.md) |

### Arquitectura (dos repos)

| Repo | Rol | Puerto |
|------|-----|--------|
| `ecommerce` | Frontend Next.js 16 (App Router) | :3000 |
| `basictech-api` (hermano) | Backend NestJS 11 + Prisma/PostgreSQL | :3001 |

El frontend consume la API en `NEXT_PUBLIC_API_URL` (sin prefijo `/api`) vía `src/lib/api.ts`. Ya **no** existen las API routes de Next ni NextAuth: la autenticación es JWT del backend. La tienda es parametrizable por cliente (`.env` del backend + tabla `store_config`): moneda `usd`, ITBMS 7 %, países de envío `PA`, prefijo de orden `BT`, umbral de envío gratis `200`, folder de Cloudinary.

---

## 2. Stack Tecnológico

### Frontend (`ecommerce`)

| Capa | Tecnología |
|------|------------|
| Framework | Next.js 16 (App Router, React 19) |
| Lenguaje | TypeScript |
| UI Components | shadcn/ui (estilo "new-york") |
| Styling | Tailwind CSS v4 (OKLCH) |
| Iconos | Lucide React |
| Tema | next-themes (dark/light) |
| Estado global | Zustand (`src/stores/`) |
| Formularios | react-hook-form + Zod |
| Cliente HTTP | `src/lib/api.ts` (fetch + JWT + refresh single-flight) |

### Backend (`basictech-api`)

| Capa | Tecnología |
|------|------------|
| Framework | NestJS 11 |
| Lenguaje | TypeScript |
| Base de datos | PostgreSQL (`basictech_shop`, Docker :5490) |
| ORM | Prisma 7 (`@prisma/adapter-pg`) |
| Auth | JWT propio: access 15 min + refresh 7 días (passport-jwt) |
| Validación | class-validator DTOs + `ValidationPipe` (`forbidNonWhitelisted`) |
| Pagos | Stripe Checkout + webhook firmado |
| Imágenes | Cloudinary (subida/borrado ADMIN) |
| Email | SMTP real (nodemailer); en desarrollo, Mailpit local (:1025/:8025) |
| Seguridad | Helmet + CORS restringido por `CORS_ORIGINS`/`APP_URL`, throttler global 100/min y en auth 10/min (5/min en forgot/reset), contraseña fuerte ≥8 con mayúscula/minúscula/dígito (máx. 72) fuera del login |
| API docs | Swagger en `/docs` |

---

## 3. Usuarios y Roles

| Rol | Descripción | Permisos vigentes |
|-----|-------------|-------------------|
| **CUSTOMER** | Cliente final | Navegar, comprar, gestionar perfil/preferencias, direcciones, favoritos y reseñas propias |
| **MODERATOR** | Vendedor/Staff (enum reservado) | Sin permisos admin vigentes: ningún endpoint lo autoriza hoy; el enum existe en el schema pero no se usa en guards |
| **ADMIN** | Administrador | Todo lo anterior + CRUD de productos, alta de categorías/marcas, cupones, subida de imágenes, cambio de estado de pedidos, dashboard, gestión de usuarios y configuración de la tienda |

La protección de rutas del frontend (`src/proxy.ts`, Next 16) usa las cookies `auth_token`/`auth_role`: `/profile/*` y `/checkout` exigen sesión, `/admin/*` exige `ADMIN` y las rutas de auth son solo para invitados. La autorización autoritativa es el guard global JWT del backend (`@Public()` / `@Roles('ADMIN')` por endpoint).

---

## 4. Funcionalidades Principales

### 4.1 Tienda Pública
- **Homepage**: Hero banner, categorías destacadas, productos destacados, sección de marcas
- **Catálogo** (`/products`): Grid de productos con filtros (marca, precio, categoría, búsqueda), ordenamiento y vista grid/lista
- **Detalle de producto** (`/products/[id]`): Galería de imágenes, especificaciones, selector de cantidad, productos relacionados y reseñas (listado, summary y alta autenticada)
- **Carrito** (`/cart`): Lista de items, cantidades editables, cupón validado contra la API y resumen con subtotal/envío/impuesto/total
- **Checkout** (`/checkout`): Sesión de Stripe Checkout calculada en el backend (impuesto, envío y moneda parametrizables); la orden se crea al confirmarse el webhook firmado de Stripe, con descuento de stock y email de confirmación. Pantallas `/checkout/success` y `/checkout/cancel`

### 4.2 Autenticación
- Registro y login con email/password (JWT access + refresh, refresh automático single-flight en el cliente)
- Recuperación de contraseña (forgot/reset por email) y cambio de contraseña
- Protección de rutas por rol (frontend `proxy.ts` + guards del backend)
- Cuenta: preferencias de notificación/idioma/moneda, descarga de datos propios (`GET /auth/me/download`) y eliminación de cuenta (`DELETE /auth/me`)

### 4.3 Perfil de Usuario
- Información personal y estadísticas
- Historial de pedidos
- Gestión de direcciones (CRUD)
- Productos favoritos (wishlist persistida en la API)
- Configuración de cuenta y preferencias

### 4.4 Panel de Administración (solo `ADMIN`)
- **Dashboard** (`/admin`): Estadísticas de ventas, pedidos, usuarios
- **Productos**: CRUD completo (`/admin/products`, `/admin/products/new`, `/admin/products/[id]/edit`) con imágenes subidas a Cloudinary
- **Pedidos**: Listado y detalle (`/admin/orders`, `/admin/orders/[id]`) con cambio de estado
- **Pagos** (`/admin/payments`): Historial de pagos/órdenes
- **Usuarios**: Listado y alta (`/admin/users`, `/admin/users/new`) con asignación de rol
- **Configuración** (`/admin/settings`): Ajustes de la tienda (vía `PUT /config`)

---

## 5. Modelo de Datos

Fuente de verdad: `basictech-api/prisma/schema.prisma` (Prisma 7 / PostgreSQL). Detalle campo a campo en [DATA-MODEL.md](./DATA-MODEL.md).

### Entidades Principales

```
User ──┬── Address (1:N)
       ├── Order (1:N) ────── OrderItem (1:N) ──── Product
       │                         │
       │                    Coupon (opcional)
       ├── Review (1:N, único por producto)
       └── WishlistItem (1:N, único por producto)

Category (1:N) ────────────────────────────────────┤
Brand (1:N) ───────────────────────────────────────┘

StoreConfig (key-value)  ·  ShippingRate (tarifas de envío)
```

### Estados de Pedido (`OrderStatus`)
```
PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
    └──────────────────────────────────────→ CANCELLED
```

### Métodos de Pago
- El enum `PaymentMethod` declara `CARD`, `TRANSFER`, `WALLET` y `CASH_ON_DELIVERY`.
- El flujo de pago implementado es **Stripe Checkout** (sesión creada por `POST /checkout`); la orden nace al llegar el webhook `POST /webhook/stripe` firmado, que además descuenta stock y envía el email de confirmación. La validación e2e local cubrió webhook válido, inválido e idempotente (Fase 4); la repetición manual con claves reales de Stripe queda como opcional en la checklist de aceptación.

### Extras implementados
- **Cupones**: CRUD ADMIN + validación pública (`PERCENTAGE`/`FIXED`, mínimo de subtotal, descuento máximo, vigencia y límite de uso).
- **Reseñas**: rating 1–5 por usuario/producto (único), con summary (promedio + distribución).
- **Wishlist**: favoritos persistidos por usuario.
- **Preferencias de usuario**: notificaciones (email/promo/producto/carrito), idioma, moneda, historial de búsqueda y perfil público.

---

## 6. Estructura de Páginas

38 páginas (`page.tsx`) en 5 grupos — ver el listado completo en [PAGES.md](./PAGES.md):

| Sección | Cantidad | Rutas ejemplo |
|---------|----------|---------------|
| Públicas (tienda + informativas) | 14 | `/`, `/products`, `/products/[id]`, `/cart`, `/about`, `/faq`, … |
| Autenticación | 4 | `/login`, `/register`, `/forgot-password`, `/reset-password` |
| Checkout | 3 | `/checkout`, `/checkout/success`, `/checkout/cancel` |
| Perfil | 7 | `/profile`, `/profile/orders`, `/profile/addresses/*`, `/profile/favorites`, `/profile/settings` |
| Admin | 10 | `/admin`, `/admin/products/*`, `/admin/orders/*`, `/admin/users/*`, `/admin/payments`, `/admin/settings` |
| **Total** | **38** | |

---

## 7. API Endpoints (NestJS, `basictech-api`)

Base: `NEXT_PUBLIC_API_URL` (default `http://localhost:3001`, sin prefijo). Swagger interactivo en `/docs`. Autorización por defecto: JWT requerido; `@Public()` = público, `@Roles('ADMIN')` = solo ADMIN.

| Recurso | Endpoints | Acceso |
|---------|-----------|--------|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/forgot-password`, `POST /auth/reset-password` | Público |
| Cuenta | `GET /auth/me`, `PATCH /auth/me/preferences`, `GET /auth/me/download`, `DELETE /auth/me`, `POST /auth/change-password` | Autenticado |
| Products | `GET /products`, `GET /products/:id` | Público |
| Products (admin) | `POST /products`, `PUT /products/:id`, `DELETE /products/:id` | ADMIN |
| Categories / Brands | `GET /categories`, `GET /brands` | Público |
| Categories / Brands (alta) | `POST /categories`, `POST /brands` | ADMIN |
| Addresses | `GET/POST /addresses`, `GET/PUT/DELETE /addresses/:id` | Autenticado (propias) |
| Orders | `GET /orders`, `POST /orders`, `GET /orders/:id` (propia o ADMIN) | Autenticado |
| Orders (admin) | `PUT /orders/:id` (cambio de estado) | ADMIN |
| Checkout / Webhook | `POST /checkout`, `POST /webhook/stripe` | Autenticado / Público (firma Stripe) |
| Upload | `POST /upload` (multipart), `DELETE /upload?publicId=` | ADMIN |
| Admin | `GET /admin/dashboard`, `GET /admin/orders` | ADMIN |
| Users (admin) | `GET /users`, `POST /users` | ADMIN |
| Coupons | `GET/POST /coupons`, `PATCH/DELETE /coupons/:id` | ADMIN |
| Coupons (validar) | `GET /coupons/validate` | Público |
| Wishlist | `GET /wishlist`, `POST /wishlist/:productId`, `DELETE /wishlist/:productId`, `DELETE /wishlist` | Autenticado |
| Reviews | `GET /reviews/product/:productId`, `GET .../summary` | Público |
| Reviews (gestión) | `POST/PATCH/DELETE /reviews/product/:productId` | Autenticado (propia) |
| Store config | `GET /config` | Público |
| Store config (admin) | `PUT /config` | ADMIN |
| Raíz | `GET /` | Público |

El detalle por recurso está en [PAGES.md](./PAGES.md) y en el README del backend (`../basictech-api/README.md`).

---

## 8. Categorías de Productos

- Computadoras/PCs
- Monitores
- Teclados
- Mouse
- Audífonos
- Almacenamiento
- Componentes (GPU, RAM, etc.)

### Marcas Soportadas
ASUS, MSI, Corsair, Logitech, Razer, HyperX, Kingston, Samsung, LG, Dell, NVIDIA, AMD (catálogo administrable: categorías y marcas se crean desde el panel admin vía la API).

---

## 9. Requisitos No Funcionales

| Aspecto | Requisito | Estado |
|---------|-----------|--------|
| **Responsive** | Mobile-first, soporte completo desktop/tablet/mobile | ✅ E2E Playwright en Chromium desktop + Pixel 7 |
| **Tema** | Soporte dark/light mode | ✅ next-themes |
| **Accesibilidad** | Nivel básico (WCAG) | ✅ axe: 0 violaciones en 5 pantallas críticas (desktop y móvil) |
| **SEO** | Server-side rendering con Next.js | ✅ App Router |
| **Performance** | Skeletons para loading states | ✅ |
| **Seguridad** | Headers/CSP, CORS restringido, rate limiting, contraseña fuerte, audit bloqueante en CI | ✅ Fase 3 cerrada (0 altas/críticas) |
| **Calidad** | Tests unitarios + e2e, cobertura con umbral ratchet, CI en cada push | ✅ Fases 1–4; e2e aún locales (repos separados) |
| **Despliegue** | Docker de producción, health endpoint real, logging estructurado y monitoreo | ⏳ Fase 6 pendiente |

---

## 10. Exclusiones (No incluido)

- Multi-idioma de interfaz (existe preferencia de idioma por usuario, sin i18n de la tienda)
- Multi-moneda por sesión (la moneda es un parámetro de tienda único por despliegue)
- Integración con marketplaces externos
- Productos digitales / suscripciones

> Cupones, reseñas y wishlist — antes listados como excluidos — ya están implementados (ver §5).

---

## 11. Fases de Implementación

### Producto
| Fase | Estado | Descripción |
|------|--------|-------------|
| 1. UI con datos mock | ✅ Completada (histórica) | Layout, componentes y páginas con datos estáticos |
| 2. Backend independiente NestJS | ✅ Completada | API Nest + Prisma/PostgreSQL; eliminadas las API routes de Next y NextAuth |
| 3. Autenticación JWT | ✅ Completada | Access + refresh, guard de rutas en frontend y guards por rol en la API |
| 4. Integración de pagos | ✅ Completada | Stripe Checkout + webhook firmado (validado e2e en local; claves reales: opcional manual) |
| 5. Deploy y optimización | ⏳ Pendiente | Docker de producción, health endpoint, logging y monitoreo (Fase 6 del Plan de Calidad) |

### Plan de Calidad (detalle en [PLAN-CALIDAD.md](./PLAN-CALIDAD.md))
| Fase | Estado | Descripción |
|------|--------|-------------|
| 1. Aseguramiento | ✅ Cerrada | CI, hooks, Dependabot, umbral de cobertura |
| 2. Verificación | ✅ Cerrada | Unitarios backend/frontend + e2e de API reales |
| 3. Seguridad | ✅ Cerrada (14/12/2026) | Headers/CSP, CORS, throttling, contraseña fuerte, audit bloqueante |
| 4. Validación | ✅ Cerrada (14/12/2026) | Mailpit, checkout→webhook e2e, Playwright móvil/Firefox, axe |
| 5. Documentar | ✅ Cerrada (15/12/2026) | Este PRD, `PAGES.md`, README y `CLAUDE.md` actualizados a la arquitectura Nest |
| 6. Despliegue y mejora continua | ⏳ Pendiente | Docker prod, health real, logging, monitoreo |
