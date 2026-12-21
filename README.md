# BasicTechShop

E-commerce de productos de computación (tienda para Panamá, moneda USD) construido con **Next.js 16 + TypeScript + Tailwind CSS** en el frontend y un **backend independiente en NestJS 11**.

> Este repo es solo el **frontend**. La API vive en el repo hermano [`../basictech-api`](../basictech-api/README.md) (NestJS + Prisma/PostgreSQL) y se consume vía `src/lib/api.ts`. Ya no hay API routes de Next (`src/app/api/*` no existe) ni NextAuth en este proyecto: la autenticación es JWT del backend (access 15 min + refresh 7 días).

## Arquitectura

| Repo | Rol | Puerto |
|------|-----|--------|
| `ecommerce` (este) | Frontend Next.js 16 (App Router) | :3000 |
| [`../basictech-api`](../basictech-api/README.md) | Backend NestJS 11 + Prisma 7/PostgreSQL | :3001 |

Flujo: el navegador llama al frontend (`:3000`), que consume la API en `NEXT_PUBLIC_API_URL` (default `http://localhost:3001`, sin prefijo `/api`) mediante el cliente `src/lib/api.ts` — JWT en `localStorage`, auto-refresh *single-flight* ante un 401, y cookies `auth_token`/`auth_role` solo para el guard de rutas en `src/proxy.ts` (convención de Next 16). La API persiste en PostgreSQL (`basictech_shop`, Docker `:5490`) y usa Stripe Checkout + webhook para pagos, Cloudinary para imágenes y SMTP (Mailpit en desarrollo, captura local sin enviar correo real).

La configuración de tienda (moneda, país de envío, umbral de envío gratis, ITBMS 7 %, prefijo de orden, folder de imágenes) es parametrizable por cliente desde el `.env` del backend y la tabla `store_config`.

> Nota histórica: este repo conserva una copia heredada en `prisma/` (schema/seed/migraciones de la época en que el backend vivía en Next). `src/` no usa Prisma; la fuente de verdad del modelo de datos es `../basictech-api/prisma/schema.prisma`.

## Descripción

BasicTechShop es una tienda online especializada en hardware, periféricos y componentes de computación. Incluye:

- **Tienda pública**: catálogo con filtros (categoría, marca, precio, búsqueda), detalle de producto con reseñas, carrito, cupones y checkout con Stripe
- **Panel de usuario**: perfil con preferencias, historial de pedidos, direcciones y favoritos (wishlist)
- **Panel de administración** (solo rol `ADMIN`): dashboard, productos (con subida de imágenes), pedidos, pagos, usuarios y configuración de la tienda

## Stack Tecnológico

| Tecnología | Uso |
|------------|-----|
| Next.js 16 | Framework frontend (App Router) |
| TypeScript | Lenguaje |
| Tailwind CSS v4 | Estilos |
| shadcn/ui | Componentes UI |
| Zustand | Estado global (`src/stores/`) |
| react-hook-form + Zod | Formularios |
| JWT | Autenticación gestionada por `basictech-api` |
| NestJS 11 + Prisma 7 | Backend y ORM (repo `../basictech-api`) |
| PostgreSQL | Base de datos (Docker, repo backend) |
| Stripe / Cloudinary | Pagos / imágenes (backend) |

## Requisitos

- Node.js 20+
- Docker (servicios del backend: PostgreSQL y Mailpit)
- El backend `../basictech-api` levantado en `:3001` para que la tienda tenga datos

## Instalación

```bash
# 1) Backend (repo hermano)
cd ../basictech-api
npm install
cp .env.example .env
docker-compose up -d          # PostgreSQL :5490 + Mailpit :8025 (UI)
SEED_PROFILE=basictech npm run db:seed
npm run start:dev             # API en http://localhost:3001 (Swagger en /docs)

# 2) Frontend (este repo)
cd ../ecommerce
npm install
cp .env.example .env          # NEXT_PUBLIC_API_URL (default http://localhost:3001)
npm run dev                   # http://localhost:3000
```

## Desarrollo

```bash
npm run dev        # Frontend en http://localhost:3000
# API Nest:      http://localhost:3001  (Swagger: http://localhost:3001/docs)
# Mailpit (UI):  http://localhost:8025  (correos de desarrollo capturados, sin envío real)
```

## Scripts Disponibles

| Script | Descripción |
|--------|-------------|
| `npm run dev` | Inicia servidor de desarrollo |
| `npm run build` | Genera build de producción |
| `npm run start` | Inicia servidor de producción |
| `npm run lint` | Ejecuta ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Tests unitarios (Vitest) |
| `npm run test:cov` | Vitest + cobertura con umbral ratchet |
| `npm run e2e` | E2E Playwright (requiere ambos repos levantados) |

## Calidad

- **CI** (`.github/workflows/ci.yml`): en cada push/PR a `master` — `lint`, `typecheck`,
  `test:cov` (Vitest con umbral de cobertura) y `build`; job de seguridad **bloqueante**
  con `npm audit --audit-level=high` (Fase 3 cerrada el 14/12/2026: 0 vulnerabilidades
  altas/críticas; el frontend quedó en 0 vulnerabilidades de cualquier nivel).
  La app manda security headers + CSP desde `next.config.ts` y exige contraseña
  fuerte (`src/lib/password-policy.ts`) al registrarse, resetear o cambiar la clave.
- **Tests**: 47 unitarios Vitest (stores y cliente API) + 30 e2e Playwright en
  Chromium desktop y Pixel 7 (móvil), con smoke en Firefox (Fase 4, 14/12/2026):
  admin, direcciones, checkout y accesibilidad axe con 0 violaciones en 5 pantallas
  críticas. Los e2e requieren `basictech-api` levantado y se ejecutan en local con
  ambos repos arriba (`DISABLE_THROTTLING=true npx playwright test`); el config
  levanta los dev servers.
- **Hooks locales** (husky + lint-staged): `pre-commit` lintea lo staged con `--fix`;
  `pre-push` corre lint + typecheck + tests unitarios.
- **Dependabot**: dependencias npm y actions, revisión semanal.
- Plan de calidad completo (criterios ISO/IEC 25010 medibles, línea base y fases):
  [docs/PLAN-CALIDAD.md](./docs/PLAN-CALIDAD.md). Checklist de aceptación manual:
  [docs/CHECKLIST-ACEPTACION.md](./docs/CHECKLIST-ACEPTACION.md).

## Estructura del Proyecto

```
src/
├── app/
│   ├── (shop)/          # Tienda pública, checkout y perfil
│   ├── (auth)/          # Login, registro y recuperación de contraseña
│   └── (admin-panel)/   # Panel de administración (/admin/*)
├── components/
│   ├── ui/              # shadcn/ui
│   ├── layout/          # Header, Footer, Nav
│   ├── home/            # Hero, categorías, destacados, marcas
│   ├── products/        # Cards, grid y filtros del catálogo
│   ├── cart/            # Carrito
│   ├── checkout/        # Resumen del pedido
│   ├── profile/         # Sidebar y navegación del perfil
│   ├── admin/           # Sidebar, formularios e ImageUpload
│   ├── auth/            # Formularios de login/registro/reset
│   └── providers/       # ThemeProvider y AuthProvider
├── lib/                 # Cliente HTTP (api.ts) y utilidades
├── stores/              # Zustand stores (auth, cart, products, admin, ...)
├── types/               # Tipos TypeScript
├── test/                # Fixtures de test
└── proxy.ts             # Guard de rutas (Next 16): cookie auth_token/auth_role
```

> Sin `src/app/api/`: este repo no define endpoints propios; todo el backend es `../basictech-api`.

## Documentación

- [PRD](./docs/PRD.md) - Documento de requisitos del producto
- [Plan](./docs/PLAN.md) - Plan de implementación
- [Modelo de datos](./docs/DATA-MODEL.md) - Schema de base de datos
- [Páginas y API](./docs/PAGES.md) - Rutas del frontend y endpoints Nest consumidos
- [Plan de Calidad](./docs/PLAN-CALIDAD.md) - Fases 1–6, gates y criterios ISO/IEC 25010
- [Checklist de Aceptación](./docs/CHECKLIST-ACEPTACION.md) - Validación manual (Fase 4)
- [Despliegue (Vercel + Render + Cloudinary)](./docs/DEPLOY.md) - Variables de entorno y pasos de producción
- Backend: [`../basictech-api/README.md`](../basictech-api/README.md) y su `CLAUDE.md`

## Licencia

MIT
