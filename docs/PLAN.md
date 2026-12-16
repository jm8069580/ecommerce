# Plan: BasicTechShop - Ecommerce de Productos de Computación

## Configuración del Proyecto
- **Nombre**: BasicTechShop
- **Mercado**: Panamá (moneda USD, ITBMS 7 %, envío nacional parametrizable)

## Stack Tecnológico
- **Frontend** (este repo): Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui + Zustand
- **Backend** (repo hermano `../basictech-api`): NestJS 11 + JWT (access 15 min + refresh 7 días)
- **Base de datos**: PostgreSQL `basictech_shop` (Docker :5490), vía Prisma 7 en el backend
- **Pagos**: Stripe Checkout + webhook firmado (la orden se crea en el webhook)
- **Imágenes**: Cloudinary · **Email**: SMTP (Mailpit en desarrollo local)
- **Icons**: Lucide React
- **Theme**: next-themes (para dark/light mode)

## Estado

| Hito | Estado |
|------|--------|
| UI y tienda pública | ✅ Completada |
| Backend Nest independiente (sin API routes de Next ni NextAuth) | ✅ Completado |
| Checkout Stripe + webhook validado e2e en local | ✅ Completado |
| Plan de Calidad Fases 1–5 (aseguramiento → documentación) | ✅ Cerradas (dic. 2026) |
| Fase 6: Docker de producción, health endpoint real, logging y monitoreo | ⏳ Pendiente |

Detalle de requisitos en [PRD.md](./PRD.md), rutas/endpoints en [PAGES.md](./PAGES.md),
modelo de datos en [DATA-MODEL.md](./DATA-MODEL.md) y fases de calidad en
[PLAN-CALIDAD.md](./PLAN-CALIDAD.md).
