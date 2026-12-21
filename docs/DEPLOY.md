# Despliegue en producción (Vercel + Railway + Neon + Cloudinary)

Arquitectura:

| Pieza | Plataforma | Repo | URL de ejemplo |
|-------|-----------|------|----------------|
| Frontend Next.js 16 | **Vercel** (framework Next.js) | `jm8069580/ecommerce` | `https://basictechshop.vercel.app` |
| API NestJS 11 (Docker) | **Railway** (auto-detecta el `Dockerfile`) | `jm8069580/basictech-api` | `https://basictech-api-production.up.railway.app` |
| PostgreSQL | **Neon** (pooled + directa) | — | `ep-xxxx.aws.neon.tech` |
| Imágenes | **Cloudinary** | — | `res.cloudinary.com` |
| Pagos | **Stripe** (opcional al inicio) | — | — |
| Email | SMTP solo en Railway **Pro** (o API HTTP cambiando código) | — | — |

Plantillas de variables (locales, ignoradas por git):

- Backend: [`basictech-api/.env.railway`](../../basictech-api/.env.railway) → pegar en Railway → Variables.
- Frontend: [`.env.vercel`](../.env.vercel) → pegar en Vercel → Environment Variables.

> El `Dockerfile` del backend es portable: también sirve en Render u otro host cambiando solo las variables de la plataforma.

## 1. Cloudinary (imágenes de productos)

1. Crear cuenta en <https://cloudinary.com> (plan gratuito suficiente).
2. En el dashboard copiar **Cloud name**, **API Key** y **API Secret**.
3. Variables (solo en el **backend** / Railway):
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_FOLDER` (opcional, default `basictech/products`)
4. No se necesita *upload preset*: la subida la hace `POST /upload` del backend con el API secret (solo ADMIN). El frontend **no** lleva variables de Cloudinary; su CSP y `next/image` ya permiten `res.cloudinary.com`.

> En local, `basictech-api/.env` tiene `CLOUDINARY_CLOUD_NAME` y `CLOUDINARY_API_KEY` vacíos: sin las tres claves la subida de imágenes desde el panel admin falla. Pegar ahí las claves para probar en local.

## 2. Base de datos en Neon

1. Crear proyecto en <https://neon.com> y elegir la región más cercana a Railway (p. ej. Neon `us-east-1` / `us-east-2` con Railway `us-east4`).
2. En **Connect** copiar las **dos** connection strings de la rama principal:
   - **Pooled** (host con `-pooler`) → `DATABASE_URL` (la usa la app en runtime).
   - **Direct** (sin `-pooler`) → `DIRECT_URL` (la usan las migraciones al arrancar).
   - Se copian tal cual, con `?sslmode=require&channel_binding=require`.
3. El contenedor ejecuta `prisma migrate deploy` usando `DIRECT_URL` y luego arranca la API con `DATABASE_URL` (ya soportado en `Dockerfile` y `prisma.config.ts`).

Plan Free de Neon: 1 GB de storage por proyecto, 100 CU-hours/mes, 5 GB de tráfico, **sin caducidad** y con *scale to zero* a los 5 min de inactividad (despierta en unos cientos de ms).

## 3. API en Railway

1. Railway → New Project → **Deploy from GitHub repo** → `jm8069580/basictech-api` (branch `master`). Railway detecta el `Dockerfile` y lo usa.
2. **Variables**: copiar las de `.env.railway` con valores reales:
   - `DATABASE_URL` (pooled de Neon) y `DIRECT_URL` (directa de Neon).
   - `JWT_SECRET` = `openssl rand -hex 32` (no reutilizar el de desarrollo).
   - `APP_URL` y `CORS_ORIGINS` = URL final del frontend en Vercel (sin `/` final; lista separada por comas si hay más de un origen; coincidencia exacta, sin comodines).
   - Tienda: `APP_NAME`, `CURRENCY`, `ORDER_PREFIX`, `SHIPPING_COUNTRIES`, `FREE_SHIPPING_THRESHOLD`, `TAX_RATE`, `CLOUDINARY_FOLDER`.
   - Cloudinary: las 3 claves del paso 1.
   - Stripe (cuando se activen pagos reales): `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` (webhook a `https://<api>.up.railway.app/webhook/stripe`).
   - `SMTP_*`: ver límites abajo. Vacío = los correos solo se registran en el log.
   - Sentry: opcional (`SENTRY_DSN`).
   - **No definir `PORT`**: Railway lo inyecta; la API escucha en `PORT` y `0.0.0.0`.
3. **Settings → Healthcheck Path**: `/health` (el `GET /health` verifica la BD y responde 200 solo si está `up`).
4. **Settings → Networking → Generate Domain**: crear el dominio público (`https://<servicio>.up.railway.app`). Railway detecta solo el puerto interno; si pide elegir, usar el valor de `PORT` que muestre la app en logs.
5. Verificar: `curl https://<api>.up.railway.app/health` → `{"status":"ok",...,"database":{"status":"up"}}`.

### Planes y límites de Railway

- **Free** ($0): $5 de uso al mes, los servicios **se duermen a los 5–10 min sin tráfico** y despiertan con la siguiente petición (cold start). Base de datos propia de Railway no incluida en Free (por eso Neon).
- **Trial**: 30 días con $5 de crédito único; al terminar hay que pasar a Free o pagar.
- **Hobby** ($5/mes, incluye $5 de uso): always-on. **Sin SMTP**.
- **Pro** ($20/mes): habilita salida **SMTP** (puertos 465/587) tras redeploy. Free/Trial/Hobby la bloquean: si se quiere correo real en Hobby, habría que cambiar `email.service.ts` a una API HTTP de email (Resend, SendGrid, …).

## 4. Sembrar la base de datos (una sola vez)

El seed crea admin, cliente demo, configuración, cupones, categorías, marcas y productos. **Es destructivo** (`deleteMany` de todas las tablas): ejecutarlo **una vez** tras el primer deploy y **nunca más** sobre una BD con datos reales.

Desde la máquina local, contra la conexión **directa** de Neon:

```bash
cd ~/proyects/basictech-api
DATABASE_URL="postgresql://...@ep-XXXX.REGION.aws.neon.tech/neondb?sslmode=require" DIRECT_URL="" \
  npm run db:deploy

DATABASE_URL="postgresql://...@ep-XXXX.REGION.aws.neon.tech/neondb?sslmode=require" DIRECT_URL="" \
  SEED_PROFILE=basictech \
  npm run db:seed
```

- Usuario admin del seed: `admin@basictech.com` / `admin123`. **Cambiar la contraseña** en cuanto se entre (la política de contraseña fuerte aplica al cambiarla).
- Las variables de tienda de Railway (`APP_URL`, `APP_NAME`, …) tienen prioridad sobre `store_config`, así que el `APP_URL` de Railway manda aunque el seed use el `.env` local.
- `DIRECT_URL=""` en el comando evita que un `DIRECT_URL` del `.env` local pise la URL de Neon.

## 5. Frontend en Vercel

1. Vercel → Add New → Project → importar `jm8069580/ecommerce`, branch `master`.
2. Framework Preset: **Next.js** (build `npm run build`, sin configurar root directory especial). No hace falta tocar el `Dockerfile` (es para self-host; en Vercel `output: standalone` se desactiva solo con `process.env.VERCEL`).
3. Environment Variables:
   - `NEXT_PUBLIC_API_URL` = `https://<api>.up.railway.app` (sin `/api`, sin `/` final) para **Production** (y también Preview/Development si se quieren probar previews).
   - ⚠️ `NEXT_PUBLIC_*` se incrusta en **build** y la CSP de `next.config.ts` también lo lee en build: si se cambia la variable, hay que **Redeployar**.
4. Deploy y probar: catálogo carga, login admin, `/api/health` del frontend responde `ok`.

## 6. Cierre del círculo (CORS)

Con la URL real de Vercel conocida, vuelve a Railway y confirma:

- `APP_URL` = `https://<proyecto>.vercel.app`
- `CORS_ORIGINS` = `https://<proyecto>.vercel.app`

Railway reinicia/redeploya al guardar variables. Si el navegador muestra errores de CORS, casi siempre es una `/` final, `http://` en vez de `https://`, o una URL de **preview** de Vercel (las previews tienen subdominios aleatorios y CORS es coincidencia exacta: hay que agregarlas a `CORS_ORIGINS` o probar contra producción).

## 7. Stripe (cuando se activen pagos reales)

1. `STRIPE_SECRET_KEY` en Railway (clave real o test).
2. En Stripe → Developers → Webhooks: endpoint `https://<api>.up.railway.app/webhook/stripe`, eventos de checkout; copiar el signing secret (`whsec_...`) a `STRIPE_WEBHOOK_SECRET` en Railway.
3. Pruebas locales con `stripe listen --forward-to localhost:3001/webhook/stripe`.

## Checklist rápido

- [ ] Cloudinary: 3 claves en Railway (y en `.env` local para subidas en dev).
- [ ] Neon: proyecto creado; `DATABASE_URL` (pooled) y `DIRECT_URL` (directa) copiadas.
- [ ] Railway: repo conectado (Dockerfile), variables completas, healthcheck `/health`, dominio generado.
- [ ] `GET https://<api>.up.railway.app/health` → `ok` / `database: up`.
- [ ] Seed ejecutado una vez contra Neon (y contraseña del admin cambiada).
- [ ] Vercel con `NEXT_PUBLIC_API_URL` apuntando a Railway (y redeploy tras cambios).
- [ ] `APP_URL` y `CORS_ORIGINS` en Railway = dominio real de Vercel.
- [ ] Stripe/SMTP/Sentry configurados según necesidad (recordar límites de planes de Railway).
