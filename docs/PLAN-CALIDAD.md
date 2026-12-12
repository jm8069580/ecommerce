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

## Criterios medibles (línea base 2026-12-12)

| Característica ISO 25010 | Métrica / gate | Línea base | Meta |
|---|---|---|---|
| Adecuación funcional | Tests unitarios backend (Jest) | 40 tests, 5 suites | Cubrir los 15 services |
| Adecuación funcional | E2E Playwright (frontend) | 17 tests (solo Desktop Chrome) | + admin, direcciones, checkout completo, móvil |
| Eficiencia de desempeño | Lighthouse / presupuesto de rendimiento | Sin medición | Medir y fijar presupuesto antes de deploy |
| Compatibilidad | Navegadores probados en e2e | Solo Chromium desktop | Agregar móvil + un segundo navegador |
| Capacidad de interacción | Auditoría de accesibilidad (labels, foco, contraste) | Sin auditoría | Revisión por pantalla crítica |
| Fiabilidad | Health endpoint, logging estructurado, monitoreo de errores | Solo `GET /` scaffold; `console.*` en webhook | Health real + logger consistente + Sentry o equivalente |
| Seguridad | `npm audit --audit-level=high` en CI | Backend 43 vulns (11 altas, 3 críticas); frontend 33 (25 altas, 2 críticas) — job en modo reporte | 0 altas/críticas y job bloqueante |
| Seguridad | Headers, CORS, rate limiting | CORS abierto; sin Helmet ni throttler | Helmet + CORS por origen (env) + throttler en auth |
| Mantenibilidad | Cobertura de statements en `**/*.service.ts` (backend) | 34,28 % (branch 25,33 %) | Ratchet: 30/25/20 hoy → 70 % al cerrar la fase de verificación |
| Mantenibilidad | Umbral Jest | **30 % statements/lines, 25 % funciones, 20 % ramas** | Subir el umbral solo cuando la cobertura real lo supere con margen |
| Flexibilidad | Parametrización por cliente (`store_config`) | Implementada | Mantener; probar con un segundo perfil de seed |
| Seguridad funcional | Integridad de pedidos/pagos | Webhook sin tests ni secreto configurado | Webhook probado con firma válida en modo test |

## Gates automáticos (Fase 1 — implementada 2026-12-12)

Ambos repos, en cada push/PR a `master` (`.github/workflows/ci.yml`):

- **basictech-api**: `format:check` (Prettier) → `lint:check` (ESLint sin `--fix`) →
  `typecheck` (`tsc --noEmit`) → `test:cov` (Jest con umbral ratchet sobre
  `**/*.service.ts`) → `build`.
- **ecommerce**: `lint` → `typecheck` → `build`. Los e2e de Playwright requieren el
  backend (repo separado) y por ahora corren en local con ambos repos levantados.
- **Seguridad (ambos)**: job `npm audit --audit-level=high` en modo reporte
  (`continue-on-error`) hasta cerrar la fase de seguridad, cuando pasa a bloqueante.
- **Dependabot**: npm + github-actions, semanal, máximo 5 PRs abiertos por ecosistema.

Hooks locales (husky + lint-staged):

- `pre-commit`: lint-staged sobre archivos staged (backend: ESLint `--fix` + Prettier;
  frontend: ESLint `--fix`).
- `pre-push`: backend `lint:check + typecheck + test`; frontend `lint + typecheck`.

## Fases y estado

- [x] **Fase 1 — Aseguramiento**: CI, hooks, Dependabot, umbral de cobertura, este plan.
- [ ] **Fase 2 — Verificación**: tests unitarios de los services en 0 %
      (`orders`, `checkout`, `webhook`, `coupons`, `wishlist`, `reviews`, `users`,
      `admin`, `addresses`, `upload`, `config`); e2e de API que reemplace el scaffold
      de `test/app.e2e-spec.ts`; pruebas unitarias de frontend (Vitest).
- [ ] **Fase 3 — Seguridad**: corregir vulnerabilidades de `npm audit` con tests;
      Helmet, CORS restringido, rate limiting en auth, política de contraseña más fuerte;
      pasar el job de auditoría a bloqueante.
- [ ] **Fase 4 — Validación**: Stripe en modo test con secreto de webhook, SMTP local
      (Mailpit) y Cloudinary de prueba; probar compra completa (checkout → pago →
      webhook → orden → email); e2e en móvil y panel admin; checklist de aceptación.
- [ ] **Fase 5 — Documentar**: actualizar PRD, `PAGES.md` y README del frontend a la
      arquitectura Nest actual (eliminadas las secciones de API routes/mock de Next).
- [ ] **Fase 6 — Despliegue y mejora continua**: Docker de producción para ambas apps,
      health endpoint real, logging estructurado y monitoreo; revisión mensual de
      auditoría y subida gradual del umbral de cobertura (rutina **Mejorar**).

## Evidencias y mejora continua

- Cada push queda evidenciado por el run de CI (calidad + seguridad) en GitHub Actions.
- La cobertura se mide en el job de calidad (`test:cov`); el umbral es un *ratchet*:
  nunca baja, y sube cuando los tests nuevos lo justifican.
- Revisión de este plan al cerrar cada fase o si un gate se vuelve ruidoso (falso positivo).
