# BasicTechShop

E-commerce de productos de computación construido con Next.js 16, TypeScript y Tailwind CSS.

## Descripción

BasicTechShop es una tienda online especializada en hardware, periféricos y componentes de computación. Incluye:

- **Tienda pública**: Catálogo con filtros, carrito y checkout
- **Panel de usuario**: Perfil, historial de pedidos y direcciones
- **Panel de administración**: Gestión de productos, usuarios y pedidos

## Nuevo enfoque: migración del backend a NestJS

Este repo es el **frontend** en Next.js. El backend (antes API routes de Next.js) se está migrando a un **API independiente en NestJS** (`../../nest/basictech-api`):

- Mismo modelo de datos Prisma/PostgreSQL (`basictech_shop`).
- Autenticación con JWT (access + refresh) en lugar de NextAuth.
- El frontend consume el API independiente de NestJS en `http://localhost:3001` mediante `src/lib/api.ts`.
- Las API routes de Next y NextAuth ya no forman parte de este proyecto.

> Detalles y estado de la migración en `../nest/basictech-api/CLAUDE.md`.

## Stack Tecnológico

| Tecnología | Uso |
|------------|-----|
| Next.js 16 | Framework frontend (App Router) |
| TypeScript | Lenguaje |
| Tailwind CSS v4 | Estilos |
| shadcn/ui | Componentes UI |
| Prisma | ORM |
| PostgreSQL | Base de datos |
| Zustand | Estado global |
| JWT | Autenticación gestionada por el API NestJS |
| NestJS 11 | Backend (migración) |

## Requisitos

- Node.js 18+
- PostgreSQL (para backend)
- Docker (opcional)

## Instalación

```bash
# Clonar repositorio
git clone <repo-url>
cd ecommerce-basictech

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env

# Iniciar base de datos con Docker (opcional)
docker-compose up -d

# Sembrar datos iniciales (opcional; normalmente se ejecuta desde basictech-api)
npm run db:seed
```

## Desarrollo

```bash
# Servidor de desarrollo
npm run dev

# Abrir http://localhost:3000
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

## Calidad

- **CI** (`.github/workflows/ci.yml`): en cada push/PR a `master` — `lint`, `typecheck`,
  `test:cov` (Vitest con umbral de cobertura) y `build`; job de seguridad **bloqueante**
  con `npm audit --audit-level=high` (Fase 3 cerrada el 14/12/2026: 0 vulnerabilidades).
  La app manda security headers + CSP desde `next.config.ts` y exige contraseña
  fuerte (`src/lib/password-policy.ts`) al registrarse, resetear o cambiar la clave. Los e2e de Playwright
  requieren `basictech-api` levantado (repo separado) y se ejecutan en local con ambos
  repos arriba.
- **Hooks locales** (husky + lint-staged): `pre-commit` lintea lo staged con `--fix`;
  `pre-push` corre lint + typecheck + tests unitarios.
- **Dependabot**: dependencias npm y actions, revisión semanal.
- Plan de calidad completo (criterios ISO/IEC 25010 medibles, línea base y fases):
  [docs/PLAN-CALIDAD.md](./docs/PLAN-CALIDAD.md).

## Estructura del Proyecto

```
src/
├── app/
│   ├── (shop)/          # Rutas públicas (tienda)
│   ├── (admin-panel)/   # Panel de administración
│   ├── (auth)/          # Login y registro
│   └── api/             # API Routes
├── components/
│   ├── ui/              # shadcn/ui
│   ├── layout/          # Header, Footer, Nav
│   ├── products/        # Componentes de productos
│   ├── cart/            # Carrito
│   └── admin/           # Panel admin
├── data/                # Datos mock
├── lib/                 # Utilidades
├── stores/              # Zustand stores
└── types/               # Tipos TypeScript
```

## Documentación

- [PRD](./docs/PRD.md) - Documento de requisitos del producto
- [Plan](./docs/PLAN.md) - Plan de implementación
- [Modelo de datos](./docs/DATA-MODEL.md) - Schema de base de datos
- [Páginas](./docs/PAGES.md) - Listado de rutas y endpoints

## Licencia

MIT
