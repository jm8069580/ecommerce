# Plan de Calidad — BasicTechShop (ecommerce + basictech-api)

Marco: unidad de Calidad de Software (flujo **Planificar → Gestionar → Documentar →
Controlar → Mejorar**; capas de aseguramiento, control, verificación y validación;
modelo **ISO/IEC 25010:2023**). Este documento define los criterios medibles,
las evidencias exigidas y el estado por fase. Se actualiza en cada cierre de fase.

## Alcance

| Repo | Rol |
|---|---|
| `ecommerce` | Frontend Next.js 16 |
| `basictech-api` | Backend NestJS + Prisma/PostgreSQL |

## Criterios medibles (línea base 2026-12-12; valores actualizados al cerrar cada fase)

| Característica ISO 25010 | Métrica / gate | Línea base | Meta |
|---|---|---|---|
| Adecuación funcional | Tests unitarios backend (Jest) | 146 tests, 19 suites (2026-12-16, Fase 6: +health controller) | Mantener los 15 services cubiertos |
| Adecuación funcional | Tests unitarios frontend (Vitest) | 47 tests, 6 archivos (2026-12-14, Fase 3: +política de contraseña y wrappers/errores del cliente API) | Sostener; sumar stores restantes |
| Adecuación funcional | E2E de API backend (`test:e2e`, supertest + BD) | 20 tests (2026-12-14, Fase 4: +5 de checkout/webhook firmado con Mailpit) | Llevarlos a CI con servicio PostgreSQL |
| Adecuación funcional | E2E Playwright (frontend) | 30 tests (2026-12-14, Fase 4: +admin, direcciones, checkout y accesibilidad) en Desktop Chrome y Pixel 7; smoke también en Firefox | Llevarlos a CI con servicios PostgreSQL/API; sumar WebKit |
| Eficiencia de desempeño | Lighthouse / presupuesto de rendimiento | Sin medición | Medir y fijar presupuesto antes de deploy |
| Compatibilidad | Navegadores probados en e2e | Chromium desktop + móvil (Pixel 7) con suite completa; Firefox con smoke (2026-12-14) | Agregar WebKit y suite completa en un segundo navegador |
| Capacidad de interacción | Auditoría de accesibilidad (labels, foco, contraste) | axe en 5 pantallas críticas: **0 violaciones** en desktop y móvil (2026-12-14) | Ampliar a checkout/admin con sesión; revisión manual con lector de pantalla |
| Fiabilidad | Health endpoint, logging estructurado, monitoreo de errores | `GET /health` (API, verifica BD → 200/503) y `GET /api/health` (frontend); logger JSON estructurado en producción (Nest Logger en webhook); Sentry opcional por `SENTRY_DSN` + filtro de excepciones 5xx (2026-12-16) | Mantener; conectar un DSN real en producción |
| Seguridad | `npm audit --audit-level=high` en CI | **Fase 3 cerrada (14/12/2026): frontend 0 vulns de cualquier nivel; backend 0 altas/críticas** (quedan 19 moderadas de tooling dev —glob/minimatch vía jest/@nestjs/cli—, que salen con el upgrade mayor de esas tools). Job **bloqueante** en ambos repos | 0 altas/críticas sostenido; limpiar moderadas dev en el próximo upgrade mayor |
| Seguridad | Headers, CORS, rate limiting, contraseñas | Helmet en API + security headers/CSP en frontend (`next.config.ts`, sin `X-Powered-By`); CORS por `CORS_ORIGINS`/`APP_URL` (nunca `*` por defecto); throttler global 100 req/min y 10/min en auth sensible (5/min en forgot/reset); contraseña fuerte ≥8 con mayúscula, minúscula y dígito (máx. 72) en register/reset/change/admin; `ValidationPipe` con `forbidNonWhitelisted` | Mantener; sumar auditoría de accesibilidad en Fase 4 |
| Mantenibilidad | Cobertura en `**/*.service.ts` (backend, 2026-12-12) | **95,65 % statements, 83,62 % ramas, 96,82 % funciones, 96,31 % líneas** | Ratchet: nunca bajar del umbral vigente |
| Mantenibilidad | Umbral Jest | **90 % statements/lines, 90 % funciones, 75 % ramas** (subido en Fase 2) | Subir el umbral solo cuando la cobertura real lo supere con margen |
| Mantenibilidad | Cobertura frontend acotada (api + 3 stores + InfoPage) | **95,04 % statements, 83,33 % ramas, 97,05 % funciones, 98,90 % líneas** (2026-12-14, Vitest 4; el conteo de ramas cambió con el upgrade y se sumaron tests del cliente API) | Umbral Vitest 80/80/70/80; ampliar el alcance cubierto |
| Flexibilidad | Parametrización por cliente (`store_config`) | Implementada | Mantener; probar con un segundo perfil de seed |
| Seguridad funcional | Integridad de pedidos/pagos | Webhook firmado válido/inválido y reenvío idempotente probados e2e con orden y email reales en local/Mailpit (2026-12-14) | Repetir con secreto real de Stripe (manual, ver `CHECKLIST-ACEPTACION.md`) |

## Gates automáticos (Fase 1 — implementada 2026-12-12)

Ambos repos, en cada push/PR a `master` (`.github/workflows/ci.yml`):

- **basictech-api**: `format:check` (Prettier) → `lint:check` (ESLint sin `--fix`) →
  `typecheck` (`tsc --noEmit`) → `test:cov` (Jest con umbral ratchet sobre
  `**/*.service.ts`) → `build`.
- **ecommerce**: `lint` → `typecheck` → `test:cov` (Vitest, umbral 80/80/70/80 sobre
  alcance acotado) → `build`. Los e2e de Playwright requieren el
  backend (repo separado) y por ahora corren en local con ambos repos levantados.
- **Seguridad (ambos)**: job `npm audit --audit-level=high` **bloqueante** desde
  la Fase 3 (14/12/2026): CI falla si aparece una vulnerabilidad alta o crítica.
- **Dependabot**: npm + github-actions, semanal, máximo 5 PRs abiertos por ecosistema.

Hooks locales (husky + lint-staged):

- `pre-commit`: lint-staged sobre archivos staged (backend: ESLint `--fix` + Prettier;
  frontend: ESLint `--fix`).
- `pre-push`: backend `lint:check + typecheck + test`; frontend `lint + typecheck`.

## Fases y estado

- [x] **Fase 1 — Aseguramiento**: CI, hooks, Dependabot, umbral de cobertura, este plan.
- [x] **Fase 2 — Verificación**: tests unitarios de los 11 services backend que
      estaban en 0 % (`orders`, `checkout`, `webhook`, `coupons`, `wishlist`,
      `reviews`, `users`, `admin`, `addresses`, `upload`, `config`) — 129 tests y
      cobertura de services de 95,65 %, umbral subido a 90/75/90/90; e2e de API real
      (13 tests) reemplazando el scaffold; unitarias de frontend con Vitest
      (34 tests: cart/wishlist/auth stores, cliente API con refresh single-flight
      y `InfoPage`), cobertura acotada de 86,64 % con umbral 80/80/70/80 en CI.
- [x] **Fase 3 — Seguridad** (14/12/2026): `npm audit fix` + upgrades (Next
      16.1.1→16.5.1, Vitest 3→4, Prisma alineado a 7.10.1 en ambos repos y
      `overrides` de `effect` a 3.22.6 —@prisma/config fijaba la versión
      vulnerable 3.20.0—) → frontend en 0 vulnerabilidades y backend con
      0 altas/críticas (19 moderadas dev vía glob/minimatch); Helmet en la API,
      security headers + CSP en el frontend (sin `X-Powered-By`), CORS
      restringido por `CORS_ORIGINS`/`APP_URL`, throttler global (100/min) y
      en auth (10/min; 5/min en forgot/reset), política de contraseña fuerte
      en API y formularios (login exento para no bloquear cuentas previas),
      `forbidNonWhitelisted`, tests nuevos (backend 143, frontend 47, e2e de
      API 15) y job de auditoría **bloqueante** en ambos CI.
- [x] **Fase 4 — Validación** (14/12/2026, local/híbrida): Mailpit en
      `docker-compose` (SMTP :1025, UI :8025) y flujo completo probado e2e
      (checkout → webhook firmado válido/inválido/idempotente → orden + stock
      + email en Mailpit); guardas de checkout/upload; Playwright con 30 tests
      en Chromium desktop + Pixel 7 (móvil) y smoke en Firefox, con specs
      nuevos de admin, direcciones, checkout y accesibilidad axe (0 violaciones
      en 5 pantallas críticas); hallazgos corregidos (idempotencia de webhook,
      race de preferencias en Ajustes, nombres/contraste/landmarks axe).
      Checklist de aceptación en `docs/CHECKLIST-ACEPTACION.md`; pendiente solo
      manual opcional: repetir Stripe/Cloudinary con claves reales.
- [x] **Fase 5 — Documentar** (15/12/2026): PRD, `PAGES.md`, README y `CLAUDE.md` del
      frontend actualizados a la arquitectura Nest real (dos repos, JWT propio, 38
      páginas y 53 endpoints Nest documentados), eliminadas las secciones de API
      routes/mock de Next en README, PRD, `PAGES.md`, `PLAN.md` y `DATA-MODEL.md`;
      en el backend se corrigieron el README (email SMTP real/Mailpit, conteo e2e de
      Fase 4) y la ruta al frontend en su `CLAUDE.md`.
- [x] **Fase 6 — Despliegue y mejora continua** (16/12/2026): Docker de producción
      para ambas apps (`Dockerfile` multi-stage no-root + `.dockerignore` +
      `docker-compose.prod.yml`; API aplica `prisma migrate deploy` al arrancar y
      expone healthcheck; frontend Next `output: standalone`), health endpoint real
      (`GET /health` en API con verificación de BD, `GET /api/health` en frontend),
      logging estructurado (JSON por línea en producción vía `JsonLoggerService`,
      legible en dev; webhook migrado a `Logger`) y monitoreo (Sentry opcional por
      `SENTRY_DSN`, captura excepciones 5xx/no controladas). Rutina **Mejorar**:
      revisión mensual de `npm audit`/Dependabot y subida gradual del umbral de
      cobertura (ratchet) cuando la cobertura real lo supere con margen.

## Evidencias y mejora continua

- Cada push queda evidenciado por el run de CI (calidad + seguridad) en GitHub Actions.
- La cobertura se mide en el job de calidad (`test:cov`); el umbral es un *ratchet*:
  nunca baja, y sube cuando los tests nuevos lo justifican.
- Revisión de este plan al cerrar cada fase o si un gate se vuelve ruidoso (falso positivo).
