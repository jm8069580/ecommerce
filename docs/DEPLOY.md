# Despliegue en producción (Vercel + Render + Cloudinary)

Arquitectura:

| Pieza | Plataforma | Repo | URL de ejemplo |
|-------|-----------|------|----------------|
| Frontend Next.js 16 | **Vercel** (framework Next.js) | `jm8069580/ecommerce` | `https://basictechshop.vercel.app` |
| API NestJS 11 (Docker) | **Render** (Web Service, Docker) | `jm8069580/basictech-api` | `https://basictech-api.onrender.com` |
| PostgreSQL | **Render Postgres** (o externo) | — | interna de Render |
| Imágenes | **Cloudinary** | — | `res.cloudinary.com` |
| Pagos | **Stripe** (opcional al inicio) | — | — |
| Email | SMTP / API HTTP (ver límites de Render) | — | — |

Plantillas de variables (locales, ignoradas por git):

- Backend: [`basictech-api/.env.render`](../../basictech-api/.env.render) → pegar en Render → Environment.
- Frontend: [`.env.vercel`](../.env.vercel) → pegar en Vercel → Environment Variables.

## 1. Cloudinary (imágenes de productos)

1. Crear cuenta en <https://cloudinary.com> (plan gratuito suficiente).
2. En el dashboard copiar **Cloud name**, **API Key** y **API Secret**.
3. Variables (solo en el **backend** / Render):
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_FOLDER` (opcional, default `basictech/products`)
4. No se necesita *upload preset*: la subida la hace `POST /upload` del backend con el API secret (solo ADMIN). El frontend **no** lleva variables de Cloudinary; su CSP y `next/image` ya permiten `res.cloudinary.com`.

> En local, `basictech-api/.env` tiene `CLOUDINARY_CLOUD_NAME` y `CLOUDINARY_API_KEY` vacíos: sin las tres claves la subida de imágenes desde el panel admin falla. Pegar ahí las claves para probar en local.

## 2. Base de datos y API en Render

1. **Postgres**: Render → New → PostgreSQL. Copiar la **Internal Database URL** (sirve si la API está en la misma región).
   - ⚠️ La BD **gratuita** de Render expira a los **30 días** (con 14 días de gracia antes de borrarse). Para producción real: plan pago de Render o un Postgres externo (Neon, Supabase, etc.).
2. **Web Service** desde `jm8069580/basictech-api`, branch `master`:
   - Runtime: **Docker** (usa el `Dockerfile` del repo).
   - Region: la misma del Postgres.
   - Health Check Path: `/health`.
   - El contenedor ya ejecuta `npx prisma migrate deploy && node dist/main` al arrancar, así que las migraciones se aplican solas en cada deploy.
3. **Environment**: copiar las variables de `.env.render` con valores reales:
   - `DATABASE_URL` = Internal Database URL.
   - `JWT_SECRET` = `openssl rand -hex 32` (no reutilizar el de desarrollo).
   - `APP_URL` = URL final del frontend en Vercel (sin `/` final).
   - `CORS_ORIGINS` = la misma URL de Vercel (lista separada por comas si hay más de un origen; coincidencia exacta, sin comodines).
   - Tienda: `APP_NAME`, `CURRENCY`, `ORDER_PREFIX`, `SHIPPING_COUNTRIES`, `FREE_SHIPPING_THRESHOLD`, `TAX_RATE`, `CLOUDINARY_FOLDER`.
   - Cloudinary: las 3 claves del paso 1.
   - Stripe (cuando se activen pagos reales): `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` (webhook a `https://<api>.onrender.com/webhook/stripe`).
   - `SMTP_*`: ver límites abajo. Vacío = los correos solo se registran en el log.
   - Sentry: opcional (`SENTRY_DSN`).
4. Deploy y verificar: `curl https://<api>.onrender.com/health` debe responder `{"status":"ok",...}` con `database: up`.

### Límites del plan Free de Render

- El servicio **se suspende a los 15 min sin tráfico** y tarda ~1 min en despertar (malo para una tienda en vivo; plan pago = always on).
- 750 horas-instancia/mes por workspace.
- **Bloquea salida SMTP a los puertos 25, 465 y 587**: `SMTP_*` con proveedor real solo funciona en instancia paga. En free, Mailpit es solo local; si se quiere email en free habría que usar la API HTTP del proveedor (requiere cambio de código en `email.service.ts`).
- Sin shell/SSH en free (por eso el seed se corre desde local, ver paso 3).

## 3. Sembrar la base de datos (una sola vez)

El seed crea admin, cliente demo, configuración, cupones, categorías, marcas y productos. **Es destructivo** (`deleteMany` de todas las tablas): ejecutarlo **una vez** tras el primer deploy y **nunca más** sobre una BD con datos reales.

Desde la máquina local, contra la **External Database URL** de Render (añadir `?sslmode=require` si no lo trae):

```bash
cd ~/proyects/basictech-api
DATABASE_URL="postgresql://USER:PASS@HOST/DBNAME?sslmode=require" \
  npm run db:deploy

DATABASE_URL="postgresql://USER:PASS@HOST/DBNAME?sslmode=require" \
  SEED_PROFILE=basictech \
  npm run db:seed
```

- Usuario admin del seed: `admin@basictech.com` / `admin123`. **Cambiar la contraseña** en cuanto se entre (la política de contraseña fuerte aplica al cambiarla).
- Las variables de tienda de Render (`APP_URL`, `APP_NAME`, …) tienen prioridad sobre `store_config`, así que el `APP_URL` de Render manda aunque el seed use el `.env` local.
- Alternativa: si en algún momento se pasa a Render pago, se puede configurar un **Pre-Deploy Command** o usar la Shell para `npx prisma migrate deploy` / seed.

## 4. Frontend en Vercel

1. Vercel → Add New → Project → importar `jm8069580/ecommerce`, branch `master`.
2. Framework Preset: **Next.js** (build `npm run build`, sin configurar root directory especial). No hace falta tocar el `Dockerfile` (es para self-host; en Vercel `output: standalone` se desactiva solo con `process.env.VERCEL`).
3. Environment Variables:
   - `NEXT_PUBLIC_API_URL` = `https://<api>.onrender.com` (sin `/api`, sin `/` final) para **Production** (y también Preview/Development si se quieren probar previews).
   - ⚠️ `NEXT_PUBLIC_*` se incrusta en **build** y la CSP de `next.config.ts` también lo lee en build: si se cambia la variable, hay que **Redeployar**.
4. Deploy y probar: catálogo carga, login admin, `/api/health` del frontend responde `ok`.

## 5. Cierre del círculo (CORS)

Con la URL real de Vercel conocida, vuelve a Render y confirma:

- `APP_URL` = `https://<proyecto>.vercel.app`
- `CORS_ORIGINS` = `https://<proyecto>.vercel.app`

Render reinicia el servicio al guardar. Si el navegador muestra errores de CORS, casi siempre es una `/` final, `http://` en vez de `https://`, o una URL de **preview** de Vercel (las previews tienen subdominios aleatorios y CORS es coincidencia exacta: hay que agregarlas a `CORS_ORIGINS` o probar contra producción).

## 6. Stripe (cuando se activen pagos reales)

1. `STRIPE_SECRET_KEY` en Render (clave real o test).
2. En Stripe → Developers → Webhooks: endpoint `https://<api>.onrender.com/webhook/stripe`, eventos de checkout; copiar el signing secret (`whsec_...`) a `STRIPE_WEBHOOK_SECRET` en Render.
3. Intervalo de reintentos y prueba con `stripe listen --forward-to` solo en local.

## Checklist rápido

- [ ] Cloudinary: 3 claves en Render (y en `.env` local para subidas en dev).
- [ ] Render Postgres creado y `DATABASE_URL` (Internal) puesta.
- [ ] Render Web Service Docker con health check `/health` y todas las variables.
- [ ] `GET https://<api>.onrender.com/health` → `ok` / `database: up`.
- [ ] Seed ejecutado una vez contra la BD de producción (y contraseña del admin cambiada).
- [ ] Vercel con `NEXT_PUBLIC_API_URL` apuntando a Render (y redeploy tras cambios).
- [ ] `APP_URL` y `CORS_ORIGINS` en Render = dominio real de Vercel.
- [ ] Stripe/SMTP/Sentry configurados según necesidad (recordar límites free de Render).
