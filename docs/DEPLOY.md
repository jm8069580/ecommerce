# Despliegue en producción (Vercel + Render + Neon + Cloudinary)

Arquitectura:

| Pieza | Plataforma | Repo | URL de ejemplo |
|-------|-----------|------|----------------|
| Frontend Next.js 16 | **Vercel** (framework Next.js) | `jm8069580/ecommerce` | `https://<proyecto>.vercel.app` |
| API NestJS 11 (Docker) | **Render** (Web Service con `Dockerfile`) | `jm8069580/basictech-api` | `https://basictech-api.onrender.com` |
| PostgreSQL | **Neon** (pooled + directa) | — | `ep-xxxx.aws.neon.tech` |
| Imágenes | **Cloudinary** | — | `res.cloudinary.com` |
| Pagos | **Stripe** (opcional al inicio) | — | — |
| Email | SMTP bloqueado en Render Free (API HTTP o instancia paga) | — | — |

Plantillas de variables (locales, ignoradas por git):

- Backend: [`basictech-api/.env.render`](../../basictech-api/.env.render) → pegar en Render → **Environment**.
- Frontend: [`.env.vercel`](../.env.vercel) → pegar en Vercel → Environment Variables.

> El `Dockerfile` del backend es portable: también sirve en Railway u otro host cambiando solo las variables de la plataforma.

## 1. Cloudinary (imágenes de productos)

1. Crear cuenta en <https://cloudinary.com> (plan gratuito suficiente).
2. En el dashboard copiar **Cloud name**, **API Key** y **API Secret** (https://console.cloudinary.com → Settings → API Keys).
3. Variables (solo en el **backend** / Render):
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
   - `CLOUDINARY_FOLDER` (opcional, default `basictech/products`)
4. No se necesita *upload preset*: la subida la hace `POST /upload` del backend con el API secret (solo ADMIN). El frontend **no** lleva variables de Cloudinary; su CSP y `next/image` ya permiten `res.cloudinary.com`.

> En local, `basictech-api/.env` tiene `CLOUDINARY_CLOUD_NAME` y `CLOUDINARY_API_KEY` vacíos: sin las tres claves la subida de imágenes desde el panel admin falla. Pegar ahí las claves para probar en local.

## 2. Base de datos en Neon

1. Crear proyecto en <https://console.neon.tech> y elegir la región más cercana a la de Render (p. ej. Render **Ohio** con Neon `aws-us-east-2`, Render **Oregon** con Neon `aws-us-west-2`, Render **Frankfurt** con Neon `aws-eu-central-1`).
2. En **Connect** copiar las **dos** connection strings de la rama principal:
   - **Pooled** (host con `-pooler`) → `DATABASE_URL` (la usa la app en runtime).
   - **Direct** (sin `-pooler`) → `DIRECT_URL` (la usan las migraciones al arrancar).
   - Se copian tal cual, con `?sslmode=require&channel_binding=require`.
3. El contenedor ejecuta `prisma migrate deploy` usando `DIRECT_URL` y luego arranca la API con `DATABASE_URL` (ya soportado en `Dockerfile` y `prisma.config.ts`). No hace falta ejecutar migraciones a mano.

Plan Free de Neon: 1 GB de storage por proyecto, 100 CU-hours/mes, 5 GB de tráfico, **sin caducidad**, hasta 100 proyectos y *scale to zero* a los 5 min de inactividad (despierta en unos cientos de ms).

## 3. API en Render

1. Render → **New → Web Service** → conectar GitHub y elegir `jm8069580/basictech-api`, branch `master`.
2. Configuración del servicio:
   - **Language / Runtime**: Docker (detecta el `Dockerfile` automáticamente).
   - **Region**: la misma (o la más cercana) de Neon.
   - **Instance Type**: Free.
   - **Health Check Path**: `/health` (el `GET /health` consulta la BD y responde 200 solo si está `up`).
3. **Environment**: pegar las variables de `.env.render` con valores reales. En el dashboard se puede usar **Add from .env** para pegar el archivo entero (evita dejar comillas literales en los valores):
   - `DATABASE_URL` (pooled de Neon) y `DIRECT_URL` (directa de Neon).
   - `JWT_SECRET` = `openssl rand -hex 32` (no reutilizar el de desarrollo).
   - `APP_URL` y `CORS_ORIGINS` = URL final del frontend en Vercel (sin `/` final; lista separada por comas si hay más de un origen; coincidencia exacta, sin comodines). Si aún no existe Vercel, se dejan para el paso 6.
   - Tienda: `APP_NAME`, `CURRENCY`, `ORDER_PREFIX`, `SHIPPING_COUNTRIES`, `FREE_SHIPPING_THRESHOLD`, `TAX_RATE`, `CLOUDINARY_FOLDER`.
   - Cloudinary: las 3 claves del paso 1.
   - Stripe (cuando se activen pagos reales): `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` (webhook a `https://<api>.onrender.com/webhook/stripe`).
   - `SMTP_*`: ver límites abajo. Vacío = los correos solo se registran en el log.
   - Sentry: opcional (`SENTRY_DSN`).
   - **No definir `PORT`**: Render lo inyecta; la API escucha en `PORT` y `0.0.0.0`.
4. Deploy. El contenedor aplica migraciones (`prisma migrate deploy`) y arranca solo; el primer build puede tardar unos minutos.
5. Copiar la URL pública del servicio (`https://<servicio>.onrender.com`) cuando quede **Live**.
6. Verificar: `curl https://<servicio>.onrender.com/health` → `{"status":"ok",...,"checks":{"database":{"status":"up",...}}}`.

### Límites del plan Free de Render

- **512 MB de RAM / 0.1 CPU**, 750 horas-instancia/mes por workspace.
- El servicio **se suspende a los 15 min sin tráfico** y tarda ~1 min en despertar (cold start; malo para una tienda en vivo, plan pago = always on).
- **Bloquea salida SMTP a los puertos 25, 465 y 587**: `SMTP_*` con proveedor real solo funciona en instancia paga. En Free los correos solo quedan en el log (o habría que cambiar `email.service.ts` a una API HTTP tipo Resend/SendGrid). Mailpit es solo local.
- La base de datos gratuita de Render **expira a los 30 días**; por eso PostgreSQL va en Neon.

## 4. Sembrar la base de datos (una sola vez)

El seed crea admin, cliente demo, configuración, cupones, categorías, marcas y productos. **Es destructivo** (`deleteMany` de todas las tablas): ejecutarlo **una vez** tras el primer deploy y **nunca más** sobre una BD con datos reales. Las migraciones ya las aplicó el contenedor en el deploy.

Desde la máquina local, contra la conexión **directa** de Neon:

```bash
cd ~/proyects/basictech-api
DATABASE_URL="postgresql://...@ep-XXXX.REGION.aws.neon.tech/neondb?sslmode=require" DIRECT_URL="" \
  SEED_PROFILE=basictech \
  npm run db:seed
```

- Usuario admin del seed: `admin@basictech.com` / `admin123`. **Cambiar la contraseña** en cuanto se entre (la política de contraseña fuerte aplica al cambiarla).
- Las variables de tienda de Render (`APP_URL`, `APP_NAME`, …) tienen prioridad sobre `store_config`, así que el `APP_URL` de Render manda aunque el seed use el `.env` local.
- `DIRECT_URL=""` en el comando evita que un `DIRECT_URL` del `.env` local pise la URL de Neon.
- Si hace falta re-aplicar migraciones a mano: mismo comando con `npm run db:deploy`.

## 5. Frontend en Vercel

1. Vercel → Add New → Project → importar `jm8069580/ecommerce`, branch `master`.
2. Framework Preset: **Next.js** (build `npm run build`, sin configurar root directory especial). No hace falta tocar el `Dockerfile` (es para self-host; en Vercel `output: standalone` se desactiva solo con `process.env.VERCEL`).
3. Environment Variables:
   - `NEXT_PUBLIC_API_URL` = `https://<servicio>.onrender.com` (sin `/api`, sin `/` final) para **Production** (y también Preview/Development si se quieren probar previews).
   - ⚠️ `NEXT_PUBLIC_*` se incrusta en **build** y la CSP de `next.config.ts` también lo lee en build: si se cambia la variable, hay que **Redeployar**.
4. Deploy y probar: catálogo carga, login admin, `/api/health` del frontend responde `ok`, y una subida de imagen en el panel admin funciona contra Cloudinary.

## 6. Cierre del círculo (CORS)

Con la URL real de Vercel conocida, vuelve a Render → Environment y confirma:

- `APP_URL` = `https://<proyecto>.vercel.app`
- `CORS_ORIGINS` = `https://<proyecto>.vercel.app`

Render reinicia/redeploya al guardar variables. Si el navegador muestra errores de CORS, casi siempre es una `/` final, `http://` en vez de `https://`, o una URL de **preview** de Vercel (las previews tienen subdominios aleatorios y CORS es coincidencia exacta: hay que agregarlas a `CORS_ORIGINS` o probar contra producción).

## 7. Stripe (cuando se activen pagos reales)

1. `STRIPE_SECRET_KEY` en Render (clave real o test).
2. En Stripe → Developers → Webhooks: endpoint `https://<api>.onrender.com/webhook/stripe`, eventos de checkout; copiar el signing secret (`whsec_...`) a `STRIPE_WEBHOOK_SECRET` en Render.
3. Pruebas locales con `stripe listen --forward-to localhost:3001/webhook/stripe`.

## Checklist rápido

- [ ] Cloudinary: 3 claves en Render (y en `.env` local para subidas en dev).
- [ ] Neon: proyecto creado; `DATABASE_URL` (pooled) y `DIRECT_URL` (directa) copiadas.
- [ ] Render: repo conectado (Dockerfile), variables completas, region, healthcheck `/health`, dominio `onrender.com` generado.
- [ ] `GET https://<api>.onrender.com/health` → `ok` / `database: up`.
- [ ] Seed ejecutado una vez contra Neon (y contraseña del admin cambiada).
- [ ] Vercel con `NEXT_PUBLIC_API_URL` apuntando a Render (y redeploy tras cambios).
- [ ] `APP_URL` y `CORS_ORIGINS` en Render = dominio real de Vercel.
- [ ] Subida de imagen en admin verificada (Cloudinary).
- [ ] Stripe/SMTP/Sentry configurados según necesidad (recordar límites del plan Free de Render).
