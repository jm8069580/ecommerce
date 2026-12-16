# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BasicTechShop is an e-commerce application for computer products. This repo is the **frontend**, built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, and shadcn/ui.

### Nuevo enfoque: migración del backend a NestJS

El backend (antes implementado como API routes de Next.js + Prisma + NextAuth + Stripe) está **migrado a un API independiente en NestJS**: `../basictech-api`.

- Mismo modelo de datos (Prisma/PostgreSQL `basictech_shop`).
- Auth en Nest con **JWT** (access 15m + refresh 7d) en lugar de NextAuth.
- El frontend consume `http://localhost:3001` (API Nest) vía `src/lib/api.ts` (cliente fetch con JWT en localStorage + auto-refresh single-flight). Las API routes de Next (`src/app/api/*`) fueron eliminadas.

Estado de la migración: **completada** (documentada en la Fase 5 del Plan de Calidad, 15/12/2026).
- ✅ Migrado a Nest: auth (register/login/refresh/me/preferencias/forgot/reset/change), products, catalog (categories/brands), orders, addresses, checkout/Stripe + webhook, upload/Cloudinary, admin dashboard/orders, users, coupons, wishlist, reviews y config de tienda.
- ✅ Frontend conectado al API Nest (`http://localhost:3001`, sin prefijo `/api`) y eliminadas las API routes de Next (`src/app/api/*` no existe) y NextAuth. Sin datos mock en producción: todo va por la API real vía los stores de Zustand.
- ⚠️ No crear features nuevas de backend en Next; implementar en Nest (`../basictech-api`) y consumirlas con el cliente `src/lib/api.ts`.
- Seguridad y validación (Fases 3–4): contraseña fuerte espejo del backend, Playwright desktop+móvil (axe 0 violaciones) y flujo checkout→webhook→orden/email validado e2e en local con Mailpit.

Auth en el frontend:
- `src/stores/auth-store.ts` (Zustand) expone `user`, `status` y `init/login/register/logout`.
- `src/components/providers/AuthProvider.tsx` llama `init()` al montar (reemplaza a SessionProvider/NextAuth).
- Tokens en `localStorage` (`bts_access_token`, `bts_refresh_token`, `bts_user`); cookies `auth_token`/`auth_role` solo para el guard de rutas en `src/proxy.ts`.

Seguridad (Fase 3, 14/12/2026):
- Headers de seguridad + CSP en `next.config.ts` (`poweredByHeader: false`); la CSP lee el API desde `NEXT_PUBLIC_API_URL`.
- Contraseña fuerte al crear/cambiar (`src/lib/password-policy.ts`: ≥8, mayúscula, minúscula, dígito, máx. 72) en registro, reset, settings y alta de usuarios admin — espejo de la política del backend. El login no la exige (cuentas previas, p. ej. el seed admin, deben poder ingresar).
- `npm audit --audit-level=high` bloqueante en CI (0 vulnerabilidades al cerrar la fase).

### Component Organization
```
src/components/
├── layout/      # Header, Footer, TopBar, MobileNav, ThemeToggle
├── home/        # HeroBanner, CategoryGrid, FeaturedProducts, BrandSection
├── products/    # ProductCard, ProductGrid, FilterSidebar, filters
├── cart/        # CartItem, CartSummary, StripeCheckoutButton
├── checkout/    # OrderSummary (el pago lo maneja Stripe vía la API)
├── admin/       # AdminSidebar, AdminHeader, StatsCard, ImageUpload
├── profile/     # ProfileSidebar, ProfileMobileNav
├── providers/   # ThemeProvider (next-themes), AuthProvider (auth JWT propio)
└── ui/          # shadcn/ui components
```

### Data Layer
- `src/lib/api.ts` - Cliente HTTP único: `fetch` a `NEXT_PUBLIC_API_URL` (default `http://localhost:3001`), JWT en `localStorage`, refresh single-flight ante 401 (cookies `auth_token`/`auth_role` solo para el guard `src/proxy.ts`)
- `src/stores/` - Stores Zustand que consumen la API: `auth-store`, `products-store`, `cart-store`, `user-store` (perfil/direcciones/pedidos), `admin-store`, `config-store`, `coupons-store`, `reviews-store`, `wishlist-store`
- `src/types/index.ts` - Core interfaces (Product, Category, CartItem, FilterState)
- `src/test/fixtures.ts` - Fixtures solo para tests unitarios (no datos de producción)

> No hay datos mock en producción: `src/data/` quedó vacío tras la migración y ninguna página usa datos estáticos (checkout, favorites, admin/payments y filtros consumen la API Nest). Los datos reales vienen de `basictech-api` (`/products`, `/auth/*`, `/orders`, etc., sin prefijo `/api`).

### Styling System
- Tailwind CSS v4 with CSS variables in OKLCH color space
- Dark/light themes via `next-themes` (class strategy)
- Theme variables in `src/app/globals.css`
- Use `cn()` utility from `src/lib/utils.ts` for class merging

### Key Patterns

- Server Components by default, `"use client"` for interactivity
- useState for local UI state (filters, quantities)
- useMemo for computed values (filtered/sorted products)
- Layouts with nested routes for shared UI (admin, profile)
- Mobile-first responsive design with Sheet components for mobile nav
- Estado global con Zustand (`src/stores/`) para carrito, productos y usuario
- Formularios con react-hook-form + zod

## Configuration

- **Path alias**: `@/*` maps to `./src/*`
- **Images**: Remote patterns configured for `images.unsplash.com` y `res.cloudinary.com`
- **shadcn/ui**: "new-york" style, "neutral" base color, lucide icons
- **Variables de entorno**: `.env` (no versionado). NO contiene ni usa `NOTION_TOKEN` (token obsoleto removido; el MCP de Notion lee del entorno, no de este repo).

## Project Plan

See `/docs/PLAN.md` for the implementation plan and `/docs/PLAN-CALIDAD.md` for the quality plan (Fases 1–5 cerradas; Fase 6 despliegue pendiente). Backend: `../basictech-api`.

## Rules

- Al momento de crear datos nuevos no uses Modales, usa paginas dedicadas para los formularios 
- no uses server actions ni route handlers de Next (este repo no tiene `src/app/api/*`); las features de backend van en Nest (`../basictech-api`) y se consumen vía `src/lib/api.ts`
- para manejo de estado global usa Zustand
- para formularios usar react-hook-form y zod
