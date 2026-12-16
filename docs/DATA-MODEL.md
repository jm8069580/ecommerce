# Modelo de Datos - BasicTechShop

## Resumen de Requisitos

- **Registro**: Auto-registro + Admin puede crear cuentas
- **Auth**: Email/Password con JWT (access 15 min + refresh 7 días), gestionado por el backend Nest
- **Inventario**: Simple (solo cantidad en stock por producto)
- **Pedidos**: Ordenes completas con tax, descuento, cupon y sesion de Stripe
- **Cupones**: Si (CRUD admin + validacion)
- **Resenas**: Si (rating 1-5, una por usuario/producto, con summary)
- **Wishlist**: Si (favoritos persistidos por usuario)
- **Roles**: Admin, Moderador/Vendedor, Cliente (ver nota en Roles y Permisos)
- **Configuracion de tienda**: Parametrizable por `.env` + tabla `store_config` (moneda, impuesto, envio, prefijo de orden)

> Fuente de verdad del schema: `basictech-api/prisma/schema.prisma` (Prisma 7 / PostgreSQL). Este documento describe ese modelo; la API que lo expone es NestJS (sin API routes de Next en este repo).

---

## Diagrama de Relaciones

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│    User     │       │   Product   │       │  Category   │
├─────────────┤       ├─────────────┤       ├─────────────┤
│ id          │       │ id          │       │ id          │
│ email       │       │ name        │◄──────│ name        │
│ password    │       │ slug        │       │ slug        │
│ name        │       │ description │       │ icon        │
│ phone       │       │ price       │       │ createdAt   │
│ role        │       │ comparePrice│       └─────────────┘
│ status      │       │ stock       │
│ createdAt   │       │ images[]    │       ┌─────────────┐
└──────┬──────┘       │ specs       │       │   Brand     │
       │              │ isNew       │       ├─────────────┤
       │              │ isFeatured  │       │ id          │
       │              │ isActive    │◄──────│ name        │
       │              │ categoryId  │       │ slug        │
       │              │ brandId     │       │ logo        │
       │              │ createdAt   │       │ createdAt   │
       │              └─────────────┘       └─────────────┘
       │
       │
       ▼
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   Address   │       │    Order    │       │ OrderItem   │
├─────────────┤       ├─────────────┤       ├─────────────┤
│ id          │       │ id          │       │ id          │
│ userId      │◄──────│ orderNumber │       │ orderId     │
│ label       │       │ userId      │───────│ productId   │
│ name        │       │ addressId   │       │ name        │
│ phone       │       │ status      │       │ price       │
│ address     │       │ subtotal    │       │ quantity    │
│ city        │       │ shipping    │       │ total       │
│ state       │       │ total       │       └─────────────┘
│ zipCode     │       │ paymentMethod│
│ isDefault   │       │ notes       │
│ createdAt   │       │ createdAt   │
└─────────────┘       └─────────────┘
```

## Descripcion de Modelos

### User (Usuarios)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| email | String | Email unico para login |
| password | String | Hash de contrasena (bcrypt) |
| name | String | Nombre completo |
| phone | String? | Telefono (opcional) |
| avatar | String? | URL de imagen de perfil |
| role | Enum | ADMIN, MODERATOR, CUSTOMER |
| status | Enum | ACTIVE, INACTIVE, SUSPENDED |
| emailNotifications / promoNotifications / productNotifications / cartReminders | Boolean | Preferencias de notificacion |
| preferredLanguage / preferredCurrency | String | Defaults `es` / `usd` |
| searchHistory / publicProfile | Boolean | Defaults `true` / `false` |

### Category (Categorias)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| name | String | Nombre (ej: "Monitores") |
| slug | String | URL-friendly (ej: "monitores") |
| icon | String? | Nombre del icono lucide |

### Brand (Marcas)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| name | String | Nombre (ej: "ASUS") |
| slug | String | URL-friendly (ej: "asus") |
| logo | String? | URL del logo |

### Product (Productos)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| name | String | Nombre del producto |
| slug | String | URL-friendly unico |
| description | String? | Descripcion detallada |
| price | Decimal | Precio actual |
| comparePrice | Decimal? | Precio anterior (para mostrar descuento) |
| stock | Int | Cantidad en inventario |
| images | String[] | Array de URLs de imagenes |
| specs | Json? | Especificaciones tecnicas (key-value) |
| isNew | Boolean | Marcar como nuevo |
| isFeatured | Boolean | Producto destacado |
| isActive | Boolean | Visible en tienda |

### Address (Direcciones)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| label | String | Etiqueta (Casa, Oficina) |
| name | String | Nombre del destinatario |
| phone | String | Telefono de contacto |
| address | String | Direccion completa |
| city | String | Ciudad |
| state | String | Departamento/Estado |
| zipCode | String | Codigo postal |
| isDefault | Boolean | Direccion predeterminada |

### Order (Pedidos)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| orderNumber | String | Numero visible (ORD-2024-001) |
| status | Enum | Estado del pedido |
| subtotal | Decimal | Suma de items |
| shipping | Decimal | Costo de envio (segun ShippingRate / umbral de envio gratis) |
| tax | Decimal | Impuesto (ITBMS 7 % por defecto, parametrizable) |
| discount | Decimal | Descuento por cupon aplicado |
| total | Decimal | Total final |
| paymentMethod | String | Metodo de pago (el flujo implementado es Stripe Checkout) |
| stripeSessionId | String? | Unico; sesion de Stripe que origino la orden (idempotencia del webhook) |
| couponId | String? | Cupon aplicado, si hubo |
| notes | String? | Notas adicionales |

### OrderItem (Items del Pedido)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| name | String | Nombre del producto (snapshot) |
| price | Decimal | Precio al momento de compra |
| quantity | Int | Cantidad |
| total | Decimal | price x quantity |

### Coupon (Cupones)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| code | String | Codigo unico (ej: `BIENVENIDA10`) |
| discountType | Enum | PERCENTAGE o FIXED |
| discountValue | Decimal | Porcentaje o monto fijo |
| minSubtotal | Decimal? | Subtotal minimo para aplicar |
| maxDiscount | Decimal? | Tope de descuento |
| status | Enum | ACTIVE, INACTIVE, EXPIRED |
| startsAt / endsAt | DateTime? | Vigencia |
| usageLimit / usedCount | Int? / Int | Limite de usos y contador |

### Review (Reseñas)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| rating | Int | 1 a 5 |
| title / comment | String? | Titulo y texto opcional |
| userId + productId | String | Unicos en conjunto: una reseña por usuario y producto |

### WishlistItem (Favoritos)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| userId + productId | String | Unicos en conjunto: un favorito por usuario y producto |

### StoreConfig (Configuracion de tienda)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| key | String (@id) | Clave (`currency`, `taxRate`, `freeShippingThreshold`, ...) |
| value | String | Valor |
| updatedAt | DateTime | Ultima actualizacion |

Fuentes de configuracion (en ese orden): variables `.env` del backend → tabla `store_config` → defaults del codigo.

### ShippingRate (Tarifas de envio)
| Campo | Tipo | Descripcion |
|-------|------|-------------|
| id | cuid | Identificador unico |
| name | String | Nombre de la tarifa |
| amount | Decimal | Costo de envio |
| currency | String | Default `usd` |
| minDays / maxDays | Int | Rango estimado de entrega |
| minSubtotal | Decimal? | Subtotal minimo al que aplica |
| isActive | Boolean | Vigente o no |

---

## Roles y Permisos

Permisos vigentes segun los guards del backend (`@Roles('ADMIN')`) y el `proxy.ts` del frontend. Nota: `MODERATOR` existe como valor del enum `UserRole`, pero ningun endpoint lo autoriza hoy — las acciones de staff exigen `ADMIN`.

| Accion | CUSTOMER | MODERATOR | ADMIN |
|--------|----------|-----------|-------|
| Ver productos | ✅ | ✅ | ✅ |
| Crear pedidos | ✅ | ✅ | ✅ |
| Ver sus pedidos | ✅ | ✅ | ✅ |
| Gestionar direcciones propias | ✅ | ✅ | ✅ |
| Ver todos los pedidos | ❌ | ❌ | ✅ |
| Crear/editar productos | ❌ | ❌ | ✅ |
| Crear/editar categorias/marcas | ❌ | ❌ | ✅ |
| Cambiar estado de pedidos | ❌ | ❌ | ✅ |
| Gestionar usuarios | ❌ | ❌ | ✅ |
| Ver estadisticas | ❌ | ❌ | ✅ |
| Configuracion del sistema | ❌ | ❌ | ✅ |

---

## Estados de Pedido

```
PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED
    ↓         ↓            ↓           ↓
    └─────────┴────────────┴───────────┴──→ CANCELLED
```

| Estado | Descripcion |
|--------|-------------|
| PENDING | Pedido creado, esperando confirmacion de pago |
| CONFIRMED | Pago confirmado |
| PROCESSING | En preparacion |
| SHIPPED | Enviado (en camino) |
| DELIVERED | Entregado |
| CANCELLED | Cancelado |

---

## API (backend NestJS)

Este repo **no** tiene `src/app/api/`: las API routes de Next fueron eliminadas en la migracion. Todos los endpoints viven en el repo hermano `basictech-api` (NestJS, `:3001`, sin prefijo `/api`, Swagger en `/docs`) y el frontend los consume via `src/lib/api.ts`.

Modulos del backend (`basictech-api/src/`): `auth`, `products`, `catalog` (categories/brands), `addresses`, `orders`, `checkout`, `webhook`, `upload`, `admin`, `users`, `coupons`, `wishlist`, `reviews`, `config` y `email`. El detalle de endpoints, metodos y accesos esta en [PAGES.md](./PAGES.md) y en el README de `basictech-api`.
