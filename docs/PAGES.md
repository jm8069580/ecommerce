# Listado de Paginas y API - BasicTechShop

> Actualizado a la arquitectura actual de dos repos: este repo (`ecommerce`) es solo el frontend Next.js en `:3000`; **no define API routes** (`src/app/api/*` no existe). Todos los endpoints viven en el backend NestJS [`../basictech-api`](../../basictech-api/README.md) (`:3001`, sin prefijo `/api`, Swagger en `/docs`) y el frontend los consume vía `src/lib/api.ts` con `NEXT_PUBLIC_API_URL`.

## Paginas Publicas (Shop)

| Ruta | Descripcion | Autenticacion |
|------|-------------|---------------|
| `/` | Homepage - Hero, categorias, productos destacados | No |
| `/products` | Catalogo de productos con filtros | No |
| `/products/[id]` | Detalle de producto (incluye reseñas) | No |
| `/cart` | Carrito de compras (con cupon) | No |
| `/about` | Sobre Nosotros | No |
| `/contact` | Contacto | No |
| `/faq` | Preguntas Frecuentes | No |
| `/help` | Redirige a `/faq` | No |
| `/shipping` | Envios y Entregas | No |
| `/returns` | Devoluciones | No |
| `/warranty` | Garantia | No |
| `/terms` | Terminos y Condiciones | No |
| `/privacy` | Politica de Privacidad | No |
| `/cookies` | Politica de Cookies | No |

## Paginas de Autenticacion

| Ruta | Descripcion | Autenticacion |
|------|-------------|---------------|
| `/login` | Inicio de sesion | Solo invitados |
| `/register` | Registro de usuario | Solo invitados |
| `/forgot-password` | Solicitar recuperacion de contraseña (email) | Solo invitados |
| `/reset-password` | Restablecer contraseña con el token del email | Solo invitados |

## Paginas de Checkout

| Ruta | Descripcion | Autenticacion |
|------|-------------|---------------|
| `/checkout` | Checkout: crea la sesion de Stripe en la API | Si |
| `/checkout/success` | Confirmacion de pago exitoso | Si |
| `/checkout/cancel` | Pago cancelado | Si |

## Paginas de Perfil de Usuario

| Ruta | Descripcion | Autenticacion |
|------|-------------|---------------|
| `/profile` | Informacion del perfil y estadisticas | Si |
| `/profile/orders` | Historial de pedidos | Si |
| `/profile/addresses` | Lista de direcciones | Si |
| `/profile/addresses/new` | Agregar nueva direccion | Si |
| `/profile/addresses/[id]/edit` | Editar direccion | Si |
| `/profile/favorites` | Productos favoritos (wishlist) | Si |
| `/profile/settings` | Configuracion de cuenta y preferencias | Si |

## Paginas de Administracion

| Ruta | Descripcion | Autenticacion |
|------|-------------|---------------|
| `/admin` | Dashboard con estadisticas | Admin |
| `/admin/products` | Gestion de productos | Admin |
| `/admin/products/new` | Crear nuevo producto | Admin |
| `/admin/products/[id]/edit` | Editar producto | Admin |
| `/admin/orders` | Listado de pedidos | Admin |
| `/admin/orders/[id]` | Detalle de pedido y cambio de estado | Admin |
| `/admin/users` | Gestion de usuarios | Admin |
| `/admin/users/new` | Crear nuevo usuario | Admin |
| `/admin/payments` | Historial de pagos/ordenes | Admin |
| `/admin/settings` | Configuracion de la tienda (`PUT /config`) | Admin |

---

## API consumida (NestJS - repo `basictech-api`)

Base: `NEXT_PUBLIC_API_URL` (default `http://localhost:3001`). No hay prefijo global: las rutas son tal cual las declara cada controller. Acceso por defecto: JWT requerido; `@Public()` = publico, `@Roles('ADMIN')` = solo ADMIN. Documentacion interactiva: `http://localhost:3001/docs`.

### Autenticacion y cuenta

| Metodo | Ruta | Descripcion | Acceso |
|--------|------|-------------|--------|
| POST | `/auth/register` | Registro de usuario | Publico |
| POST | `/auth/login` | Login (access + refresh) | Publico |
| POST | `/auth/refresh` | Renovar access token | Publico |
| POST | `/auth/forgot-password` | Solicitar reset por email | Publico |
| POST | `/auth/reset-password` | Restablecer contraseña | Publico |
| GET | `/auth/me` | Usuario actual (con preferencias) | Autenticado |
| PATCH | `/auth/me/preferences` | Actualizar preferencias | Autenticado |
| GET | `/auth/me/download` | Descargar datos propios | Autenticado |
| DELETE | `/auth/me` | Eliminar cuenta y datos | Autenticado |
| POST | `/auth/change-password` | Cambiar contraseña | Autenticado |

### Productos

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/products` | Listar productos (filtros, busqueda, paginacion) |
| GET | `/products/:id` | Obtener producto (por id o slug) |
| POST | `/products` | Crear producto — ADMIN |
| PUT | `/products/:id` | Actualizar producto — ADMIN |
| DELETE | `/products/:id` | Eliminar producto — ADMIN |

### Categorias, Marcas y Configuracion de tienda

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/categories` | Listar categorias — Publico |
| POST | `/categories` | Crear categoria — ADMIN |
| GET | `/brands` | Listar marcas — Publico |
| POST | `/brands` | Crear marca — ADMIN |
| GET | `/config` | Configuracion publica de la tienda — Publico |
| PUT | `/config` | Actualizar configuracion — ADMIN |

### Ordenes

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/orders` | Ordenes del usuario autenticado |
| POST | `/orders` | Crear orden |
| GET | `/orders/:id` | Detalle (orden propia o ADMIN) |
| PUT | `/orders/:id` | Cambiar estado — ADMIN |

### Direcciones

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/addresses` | Listar direcciones del usuario |
| POST | `/addresses` | Crear direccion |
| GET | `/addresses/:id` | Obtener direccion |
| PUT | `/addresses/:id` | Actualizar direccion |
| DELETE | `/addresses/:id` | Eliminar direccion |

### Pagos (Stripe) e imagenes

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| POST | `/checkout` | Crear sesion de Stripe Checkout — Autenticado |
| POST | `/webhook/stripe` | Webhook de Stripe (crea la orden, descuenta stock, envia email) — Publico con firma |
| POST | `/upload` | Subir imagen a Cloudinary (multipart, campo `file`) — ADMIN |
| DELETE | `/upload?publicId=` | Borrar imagen de Cloudinary — ADMIN |

### Admin y Usuarios

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/admin/dashboard` | Estadisticas del dashboard — ADMIN |
| GET | `/admin/orders` | Listar todas las ordenes — ADMIN |
| GET | `/users` | Listar usuarios — ADMIN |
| POST | `/users` | Crear usuario — ADMIN |

### Cupones, Favoritos y Reseñas

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/coupons` | Listar cupones — ADMIN |
| POST | `/coupons` | Crear cupon — ADMIN |
| PATCH | `/coupons/:id` | Actualizar cupon — ADMIN |
| DELETE | `/coupons/:id` | Eliminar cupon — ADMIN |
| GET | `/coupons/validate` | Validar un cupon — Publico |
| GET | `/wishlist` | Favoritos del usuario — Autenticado |
| POST | `/wishlist/:productId` | Agregar favorito — Autenticado |
| DELETE | `/wishlist/:productId` | Quitar favorito — Autenticado |
| DELETE | `/wishlist` | Vaciar favoritos — Autenticado |
| GET | `/reviews/product/:productId` | Reseñas del producto — Publico |
| GET | `/reviews/product/:productId/summary` | Promedio y distribucion — Publico |
| POST | `/reviews/product/:productId` | Crear reseña propia — Autenticado |
| PATCH | `/reviews/product/:productId` | Actualizar reseña propia — Autenticado |
| DELETE | `/reviews/product/:productId` | Eliminar reseña propia — Autenticado |

### Raiz

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | `/` | Ruta raiz del scaffold de la API — Publico |

---

## Estructura de Layouts

```
src/app/
├── layout.tsx                    # Root layout (ThemeProvider, AuthProvider)
├── (shop)/                       # Grupo de rutas publicas
│   ├── layout.tsx                # Layout con Header, Footer
│   ├── page.tsx                  # Homepage
│   ├── products/
│   ├── cart/
│   ├── checkout/
│   ├── profile/
│   │   └── layout.tsx            # Layout con sidebar de perfil
│   └── about/ contact/ faq/ help/ shipping/ returns/ warranty/
│       terms/ privacy/ cookies/  # Paginas informativas
├── (auth)/                       # Grupo de rutas de autenticacion
│   ├── layout.tsx
│   ├── login/  register/  forgot-password/  reset-password/
└── (admin-panel)/                # Grupo de rutas admin
    └── admin/
        ├── layout.tsx            # Layout con AdminSidebar
        ├── page.tsx              # Dashboard
        ├── products/             # + new/ y [id]/edit/
        ├── orders/               # + [id]/
        ├── users/                # + new/
        ├── payments/
        └── settings/
```

## Proteccion de Rutas (Frontend `proxy.ts` + guards del backend)

En Next 16 el guard vive en `src/proxy.ts` y lee las cookies `auth_token` / `auth_role` que `src/lib/api.ts` setea al autenticar (los tokens JWT viven en `localStorage`; las cookies son solo para el guard):

- **Rutas protegidas** (`/profile/*`, `/checkout/*`): requieren cookie `auth_token`; sin sesion redirige a `/login?callbackUrl=...`
- **Rutas admin** (`/admin/*`): requieren cookie `auth_role=ADMIN`; sin el rol redirige a `/`
- **Rutas de invitados** (`/login`, `/register`, `/forgot-password`, `/reset-password`): con sesion activa redirige a `/`
- El matcher excluye `_next/static`, `_next/image` y `favicon.ico`

> Es solo la primera barrera: la autorización real la impone el backend Nest (guard global JWT con `@Public()`/`@Roles('ADMIN')` por endpoint). Un acceso directo a la API sin token válido recibe 401 aunque el frontend haya dejado pasar la ruta.

---

## Resumen

| Categoria | Cantidad |
|-----------|----------|
| Paginas Publicas (tienda + informativas) | 14 |
| Paginas de Autenticacion | 4 |
| Paginas Checkout | 3 |
| Paginas Perfil | 7 |
| Paginas Admin | 10 |
| **Total Paginas** | **38** |
| Endpoints Nest consumidos | 53 (16 controllers en `basictech-api`) |
| API routes de Next en este repo | 0 (eliminadas en la migracion) |
