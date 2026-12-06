# Especificación técnica: Findy (MVP)

Estado: v2.0. Sustituye a la v1.0. Describe lo implementado en las fases 0 a 4 y lo que queda pendiente (fases 5 a 9).
Basada en: `mvp/functional-spec.md` v2.0. Las referencias RF-, RN- y RNF- apuntan a ese documento y las referencias [D#] a sus decisiones.
Las desviaciones respecto a la v1.0 están listadas en la sección 17.

## 1. Alcance técnico
Aplicación web de e-commerce con catálogo público, carrito, checkout, área de cliente y panel de administración. Incluye autenticación propia, recuperación de contraseña por email, pagos simulados y gestión de imágenes de producto.

## 2. Stack
Implementado:
- Next.js 16.5.0 con App Router, React 19.3.1 y TypeScript. `cacheComponents: true` activo.
- Tailwind CSS 4.3.3 y componentes shadcn/ui (estilo base-nova, con `@base-ui/react`). Iconos con `lucide-react`.
- Prisma 7.10.1 con el adaptador `@prisma/adapter-pg`. El cliente se genera en `lib/generated/prisma` (no versionado) y la configuración está en `prisma.config.ts`.
- PostgreSQL 17 en Docker para desarrollo (contenedor `findy-postgres`, puerto 5432).
- Zod 4 para validación en el servidor y en los formularios.
- Argon2id con `@node-rs/argon2` para contraseñas.
- Resend para email (en desarrollo, el contenido se escribe en la consola del servidor).
- `@vercel/blob` instalado; la subida de imágenes llega en la fase 7.
- `@upstash/ratelimit` y `@upstash/redis` para limitar intentos.
- Vitest 4 para unitarios y Playwright para e2e.
- `react-hot-toast` para avisos breves (el `Toaster` está en el layout raíz).

Pendiente de decisión de despliegue: Neon como PostgreSQL de producción y Vercel como hosting.

## 3. Arquitectura
- `proxy.ts` (raíz): comprueba la presencia de la cookie de sesión en `/checkout`, `/account` y `/admin` y redirige a `/login?next=...`. No consulta la base de datos.
- DAL (`lib/auth/dal.ts`): `getCurrentUser` (memorizado por petición), `verifySession(returnTo)` y `requireAdmin()`. Son la comprobación autoritativa.
- Acciones de servidor: `lib/auth/actions.ts` (autenticación) y `lib/cart/actions.ts` (carrito).
- Lógica pura en `lib/domain` (sin dependencias de Next ni de Prisma), probada con Vitest.
- Consultas del catálogo en `lib/catalog/queries.ts`, con `"use cache"`.
- Servicios externos detrás de interfaces: `EmailService` (`lib/services/email.ts`), `PaymentProvider` (`lib/payments/provider.ts`) e imágenes en `lib/storage/images.ts`.

## 4. Estructura de carpetas
- `app/(public)/`: layout público con cabecera y pie; `/` (landing), `/shop`, `/shop/[slug]`, `/cart`, `/checkout`, `/checkout/confirmation/[orderNumber]`, `/login`, `/register`, `/forgot-password`, `/reset-password` y `/account` (perfil, contraseña y pedidos).
- `app/admin/`: layout con navegación lateral, productos, marcas, categorías y pedidos. `/admin` redirige a `/admin/products`.
- `app/(public)/error.tsx`: error boundary de las páginas públicas.
- `components/ui/`: componentes de shadcn/ui.
- `components/auth/`: formularios de autenticación y `AuthCard`.
- `components/catalog/`: tarjetas, filtros, paginación, valoraciones, estado de stock, precio e imágenes.
- `components/cart/`: contador, botón de añadir, selector de cantidad, compra en ficha, vista del carrito y hook del carrito.
- `components/layout/`: cabecera (con buscador) y pie públicos.
- `components/stores/`: disponibilidad en tiendas de la ficha (ubicación, ciudad, distancia y enlaces).
- `lib/auth/`: contraseñas, tokens, sesiones, DAL, acciones, rate limit y redirecciones seguras.
- `lib/cart/`: `schemas.ts` (sin base de datos), `service.ts` (con base de datos), `actions.ts`, `guest-storage.ts` y `cart-client.ts` (cliente).
- `lib/catalog/`: consultas, tipos y mapeo de filas, `page-href.ts`.
- `lib/stores/`: consultas de tiendas y disponibilidad por producto.
- `lib/domain/`: `orders.ts`, `pricing.ts`, `cart.ts`, `catalog.ts`, `stock.ts`, `stores.ts` (distancia, WhatsApp y rutas).
- `lib/validations/`: `auth.ts` y `catalog.ts`.
- `lib/db/client.ts`: cliente de Prisma singleton.
- `prisma/`: `schema.prisma`, `seed.ts` y `migrations/`.
- `tests/unit/` (Vitest) y `tests/e2e/` (Playwright, con `db.ts` para preparar datos).

## 5. Modelo de datos
Convenciones: claves UUID, nombres en snake_case, importes en céntimos enteros (`*_cents`), fechas con zona horaria (`timestamptz`).

Tablas implementadas:
- `users`: id, name, email (único, en minúsculas), password_hash, role (`CUSTOMER` o `ADMIN`), phone, datos de envío (nulos hasta que se guardan) [D18], created_at, updated_at.
- `sessions`: id, user_id, token_hash (único), expires_at.
- `password_reset_tokens`: id, user_id, token_hash (único), expires_at, used_at.
- `brands`: id, name (único), slug (único, usado por los filtros) [RF-TI-02].
- `categories`: id, name (único), slug (único). Un solo nivel [D2].
- `products`: id, name, slug (único), description, price_cents, stock (`>= 0`), is_featured [D5], deleted_at (baja lógica) [D19], rating_avg (decimal 3,2), rating_count, brand_id, category_id. Índices en deleted_at, category_id, brand_id, price_cents e is_featured.
- `product_images`: id, product_id (cascada), url, position.
- `ratings`: id, user_id, product_id, stars (`1..5`), restricción única por usuario y producto [D3].
- `cart_items`: id, user_id, product_id, quantity (`>= 1`), price_cents (precio del momento, para avisos [D26]). Restricción única por usuario y producto.
- `orders`, `order_items`, `order_events`: en uso desde la fase 5. `order_number_seq` genera el número de pedido.
- `stores`: id, name (único), address, city, postal_code, phone (solo dígitos, con prefijo de país, para `wa.me`), latitude, longitude, is_active, created_at, updated_at. CHECK de latitud (-90 a 90) y longitud (-180 a 180).
- `store_stocks`: id, store_id y product_id (cascada), quantity (`>= 0`), updated_at. Restricción única por tienda y producto. Es informativa y no descuenta `products.stock` [D31].

Restricciones CHECK añadidas en la migración inicial: stock y precios no negativos, cantidades del carrito y de pedido de al menos 1, estrellas entre 1 y 5, total de pedido no negativo.

Migraciones aplicadas: inicial (`20261206035237_init`), slug de marcas con relleno desde el nombre (`brand_slug`) y precio del momento en el carrito con relleno desde el precio actual (`cart_price_snapshot`).

## 6. Rutas y control de acceso
- Públicas, con cabecera y pie: `/`, `/shop`, `/shop/[slug]`, `/cart`, `/login`, `/register`, `/forgot-password`, `/reset-password`.
- Protegidas por `proxy.ts` y por la DAL: `/account` (con sus subrutas), `/checkout` y `/admin`.
- Solo administrador: `/admin`. Un cliente recibe 404, no 403, para no revelar que el área existe.
- Las páginas protegidas y la ficha de producto usan `export const instant = false`. Así las redirecciones y el 404 tienen código de estado real.
- La DAL revalida la sesión en cada petición. La cookie solo indica que existe una sesión.

## 7. Autenticación
- Registro: validación Zod, email en minúsculas, hash Argon2id y mensaje de campo si el email ya existe [D9]. Tras el registro se fusiona el carrito de visitante (RN-05).
- Login: verificación con un hash de referencia cuando el email no existe, para no revelar cuentas. Error genérico [RF-AU-02]. Tras el login se fusiona el carrito de visitante.
- Sesiones: token aleatorio de 32 bytes en cookie `findy_session` (`httpOnly`, `sameSite=lax`, `secure` en producción). La base de datos guarda solo su hash SHA-256 y es la autoridad: la sesión caduca a los 14 días y se renueva si le quedan menos de 7. La cookie dura 30 días, de modo que la base de datos decide.
- Recuperación: token de 32 bytes, hash en base de datos, caducidad de 1 hora y un solo uso. Restablecer la contraseña borra las sesiones del usuario [RF-AU-04]. La respuesta es igual exista o no la cuenta [RF-AU-03].
- Cambio de contraseña desde la cuenta: exige la contraseña actual y cierra las demás sesiones [RF-PE-05].
- Limitación de intentos (Upstash): login por email e IP, registro por IP, recuperación por email e IP. Sin configuración: en desarrollo no limita; en producción falla cerrado.
- Redirección de retorno: `safeNextPath` rechaza URLs absolutas, rutas `//` y caracteres de control.
- Primer administrador: `prisma/seed.ts` crea o promueve un usuario desde `ADMIN_EMAIL` y `ADMIN_PASSWORD` [D10].

## 8. Carrito
Visitante:
- Las líneas se guardan en `localStorage` con la clave `findy.cart.v1`: `{ productId, quantity, priceCents }` [D11].
- El servidor valida cada operación con Zod. El precio del cliente solo sirve para detectar cambios; el precio cobrable lo fija el servidor [D29].

Usuario:
- Las líneas viven en `cart_items`.
- Todas las operaciones de un usuario se ejecutan en una transacción que bloquea su fila (`SELECT ... FOR UPDATE` sobre `users`), para que dos pestañas no pierdan cambios [RNF-06].
- Solo se escribe si el carrito cambia.

Acción única `cartAction` con operaciones:
- `view`: solo lectura. La usa la cabecera, para el contador.
- `sync`: lectura que persiste precios y stock vigentes, y devuelve los avisos. La usa la página del carrito al abrirse.
- `add`, `set`, `remove`: mutaciones. Limitan la cantidad al stock y devuelven los avisos [RF-TI-05 a RF-TI-07].

Avisos (`buildNotices`), por línea:
- Stock insuficiente o producto retirado: "Solo quedan N unidades de X" o "X ya no está disponible" [RF-TI-11, D27].
- Cambio de precio: "El precio de X ha cambiado de A a B" [RF-TI-10, D26].
- Los avisos de la última acción sustituyen a los de la carga. El aviso de un producto que ya no está en el carrito se muestra arriba.

Entre pestañas:
- Cada cambio se notifica con un evento local y con `BroadcastChannel` (`findy-cart`). La página del carrito muestra "Tu carrito se ha actualizado en otra pestaña" cuando la otra pestaña lo cambia [RF-TI-12, D28].

Fusión:
- Los formularios de login y registro envían el carrito del navegador en el campo oculto `guestCart`. La acción fusiona ambos carritos con `mergeCartLines` y el precio actual [RN-05].
- Con sesión, el `localStorage` se vacía cuando el servidor lo confirma, para no fusionar dos veces.
- Se recarga el carrito en cada cambio de ruta, porque el layout público no se desmonta al navegar.

## 9. Catálogo
- Parámetros de URL: `category` (slug), `brand` (uno o varios slugs), `minPrice` y `maxPrice` (euros, convertidos a céntimos), `minRating` (1 a 5), `sort` y `page`. Se validan con Zod y los valores no válidos se ignoran [RF-TI-02, RF-TI-03].
- Ordenación: `price_asc`, `price_desc`, `rating_desc`, `rating_asc` (los productos sin valoración van al final), `brand_asc`, `brand_desc`. Por defecto, `created_at` descendente. Desempate por id para una paginación estable.
- Paginación por desplazamiento de 12 productos [D21]. Una página fuera de rango muestra la última.
- Todas las lecturas excluyen `deleted_at` [RF-AD-03].
- Búsqueda `q`: texto recortado de hasta 100 caracteres. Coincide sin distinguir mayúsculas con el nombre del producto, su marca o su categoría, y se combina con los filtros [D30, RF-TI-13].
- Los filtros forman un único formulario GET (`app/(public)/shop/page.tsx`). Funcionan sin JavaScript. En móvil se pliegan en un panel sobre el listado (`CollapsibleFilters`).
- Caché: las funciones de consulta usan `"use cache"` con `cacheTag("products")` y `cacheLife("hours")`. Devuelven solo valores serializables. Las mutaciones de administración (fase 7) invalidarán la etiqueta.
- Imágenes: `next/image` con `remotePatterns` para `*.public.blob.vercel-storage.com`. Sin imagen se muestra un placeholder [RNF-04].

## 10. Checkout y pedidos (implementado, fase 5)
Creación del pedido (Server Action `placeOrder`):
1. Verifica sesión y valida dirección y método de pago con Zod [RF-CH-01 a RF-CH-03].
2. Abre una transacción con bloqueo de filas. Revalida precio y stock de cada línea [RN-09]. Si falta stock, el pedido no se crea [RF-CH-05].
3. Descuenta el stock con una actualización condicionada: `UPDATE products SET stock = stock - :qty WHERE id = :id AND stock >= :qty`.
4. Inserta `orders` y `order_items` con snapshots de nombre, precio y dirección [RN-03]. Estado inicial `PENDING`.
5. Guarda la dirección en el perfil [D18] y vacía `cart_items`.
6. Si el pago es con tarjeta, llama a `PaymentProvider.charge`. Si tiene éxito, pasa a `PAID`. Si falla, cancela el pedido y restaura el stock en otra transacción.
7. Envía el email de confirmación después del commit. Si el envío falla, se registra el error y el pedido queda creado [D17].

Cancelación: función `cancelOrder`, solo desde `PENDING` o `PAID` [D15]. Restaura el stock y registra el evento. Se usa tanto desde el cliente como desde administración.

Cambio de estado: `transitionOrder(from, to)` valida la matriz de la sección 7 de la especificación. Cada cambio registra un `order_events`.

Número de pedido: secuencia `order_number_seq` con formato `FND-000000` (`formatOrderNumber`).

Importes: `total_cents` es la suma de `unit_price_cents * quantity`. Sin cálculo de impuestos ni de envío [RN-01].

El enlace "Finalizar compra" del carrito lleva a `/checkout` para usuarios con sesión (RF-CH-06). Los visitantes pasan antes por login.

## 11. Pagos simulados (implementado, fase 5)
- Interfaz `PaymentProvider` con `charge({ orderId, amountCents })`.
- Implementación simulada que aprueba siempre, con `PAYMENT_SIMULATE_FAILURE=true` para probar el error.
- No se guardan datos de tarjeta [D12].

## 12. Email
- `EmailService` con dos implementaciones: Resend (si hay `RESEND_API_KEY`) y transporte de desarrollo que escribe en la consola del servidor. En producción, sin clave, la aplicación no arranca el envío.
- Plantillas de restablecimiento y de confirmación de pedido implementadas [D17].

## 13. Imágenes de producto (implementado, fase 7)
- Subida desde una Server Action protegida para administradores.
- JPEG, PNG o WebP, máximo 5 MB por archivo y 8 imágenes por producto (propuesta).
- Validación de tipo y tamaño en servidor. Almacenamiento en Vercel Blob y URL en `product_images`.
- Borrado del archivo al eliminar la imagen.

## 14. Caché, rendimiento y seguridad
Caché:
- Catálogo público: `"use cache"` con etiqueta `products`.
- Carrito, cuenta y administración: sin caché, dentro de `Suspense` o como rutas bloqueantes.
- Ninguna función con `"use cache"` lee cookies ni sesión. Las lecturas por petición se pasan como argumentos.

Seguridad:
- Argon2id; tokens guardados como hash; cookies `httpOnly` [RNF-03].
- Validación Zod en todas las acciones. Ningún precio, total ni estado llega del cliente como fuente de verdad.
- Autorización por recurso: las consultas de pedidos y carrito filtran por el usuario de la sesión.
- Limitación de intentos con Upstash.
- Redirecciones de retorno validadas.
- Cabeceras en `next.config.ts`: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options` y `Permissions-Policy`. Pendiente: CSP, que requiere revisar los scripts de Next.

Concurrencia:
- Las escrituras del carrito de un usuario se serializan con un bloqueo de fila [RNF-06].
- El stock se descuenta con actualización condicionada.

Accesibilidad: componentes con foco visible, etiquetas en los campos, avisos con `role="status"` y estados que no dependen solo del color [RNF-04].

## 15. Variables de entorno
Se guardan en `.env.local`, que no se versiona. `.env.example` lista las variables sin valores.
- `DATABASE_URL`: PostgreSQL.
- `APP_URL`: URL base, usada en los enlaces de email.
- `EMAIL_FROM` y `RESEND_API_KEY`: email.
- `BLOB_READ_WRITE_TOKEN`: almacenamiento de imágenes (fase 7).
- `UPSTASH_REDIS_REST_URL` y `UPSTASH_REDIS_REST_TOKEN`: limitación de intentos.
- `PAYMENT_SIMULATE_FAILURE`: opcional, por defecto `false`.
- `ADMIN_EMAIL` y `ADMIN_PASSWORD`: usados por el seed para crear el administrador. `ADMIN_PASSWORD` se añadió respecto a la v1.0.

## 16. Testing y calidad
- Integración (Vitest, `npm run test:integration`): 6 tests contra la base de datos de desarrollo. Cubren la competencia por la última unidad, el aviso de stock insuficiente, la devolución de stock al cancelar, la unicidad del stock por tienda, la cantidad no negativa y el rango de latitud.
- Unitarios (Vitest): 94 tests. Cubren transiciones y cancelación de pedido, cálculo de totales y conversión de euros, fusión y operaciones del carrito, avisos y comparación de carritos, validación del carrito de visitante, filtros, paginación, estado de stock, formato y URLs de paginación, autenticación (hash, tokens, redirecciones, esquemas), distancia, enlaces de WhatsApp y de ruta, validación de tiendas y parámetro `q`.
- End-to-end (Playwright): 31 tests en Chromium. Los de pedidos cubren checkout contra reembolso, cancelación con restauración de stock, calificación tras entrega y alta de producto desde administración. Los de tiendas cubren la búsqueda desde la cabecera, la ordenación por distancia con ubicación simulada, el filtro por ciudad sin permiso y el alta de tienda desde administración. Cubren registro, login, rutas protegidas, cierre de sesión, control de acceso de administración, recuperación de contraseña, catálogo (paginación, filtros, orden, baja lógica, 404), y carrito (visitante, límite de stock, fusión al login, avisos de precio y stock, aviso entre pestañas).
- Los tests e2e preparan y limpian datos con `pg` (`tests/e2e/db.ts`) porque el cliente de Prisma es ESM y no carga en el runner de Playwright.
- `playwright.config.ts` arranca `npm run dev` y carga `.env.local`.
- Verificaciones antes de cada entrega: `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` y `npm run build`.
- Las migraciones se revisan antes de aplicarse en producción.
- Test de concurrencia de compras: hecho en la integración. Pendiente: prueba de carga del bloqueo del carrito.

## 17. Desviaciones respecto a la v1.0
- Vitest 4 en lugar de 5, porque Vitest 5 exige `@types/node` 22 y el proyecto usa `@types/node` 20.
- Prisma 7.10.1 en lugar de la RC 8, porque el tag `latest` apunta a una versión candidata.
- Acceso de cliente a `/admin`: 404 con `notFound()` en lugar de `forbidden()`, porque `forbidden()` requiere el flag experimental `authInterrupts`.
- Cookie de 30 días con caducidad real de 14 días en base de datos, renovable.
- Filtro de marca por slug: se añadió `brands.slug`.
- Precio del momento en `cart_items` y en las líneas de invitado, para avisar de cambios de precio.
- Bloqueo por usuario en las escrituras del carrito, que no estaba en la v1.0.
- `/account` en el grupo público, con cabecera, en lugar de fuera del layout. Su layout usa `main`.
- Filtros en móvil en un panel plegable (`CollapsibleFilters`) en lugar de un Sheet deslizante.
- Navegación de categorías en móvil como fila bajo la cabecera.
- La página de `/account` muestra "Mi perfil" como encabezado.
- `/admin` redirige a `/admin/products` en lugar de mostrar un panel de inicio.
- Botón de añadir al carrito de la tarjeta sustituido por el componente común `AddToCartButton`, con aviso por toast.
- `ADMIN_PASSWORD` añadida a las variables de entorno.

## 18. Tiendas físicas y disponibilidad (fase 10)
Datos y consultas:
- `getProductStoreAvailability(productId)` (`lib/stores/queries.ts`) devuelve las tiendas activas con la cantidad del producto. Si una tienda no tiene registro, cuenta como 0. Usa `"use cache"` con las etiquetas `stores` y `products`.
- Las acciones de administración de tiendas y de stock por tienda invalidan ambas etiquetas.

Ubicación:
- El componente `StoreAvailability` pide la ubicación con la Geolocation API cuando el cliente pulsa "Usar mi ubicación". Si la deniega o falla, ofrece un selector de ciudad [D32].
- La cabecera `Permissions-Policy` de `next.config.ts` debe permitir `geolocation=(self)`. Con `geolocation=()` el navegador bloquea la petición aunque el cliente acepte, como ocurrió en la primera ejecución de las pruebas.
- La distancia se calcula en el navegador con la fórmula de Haversine (`lib/domain/stores.ts`). La ubicación no se guarda ni se envía al servidor [D33].

Contacto:
- WhatsApp: `https://wa.me/<teléfono>?text=<mensaje>`, con el nombre del producto y de la tienda codificados con `encodeURIComponent` [D34].
- Cómo llegar: `https://www.google.com/maps/dir/?api=1&destination=<lat>,<lng>` [D34].

Administración:
- `/admin/stores`, `/admin/stores/new` y `/admin/stores/[id]` con `requireAdmin()`. La baja es lógica con `is_active` [RF-AD-08].
- Stock por tienda en la ficha de producto de administración. Un campo vacío cuenta como 0 y las cantidades se validan como enteros entre 0 y 100000 [RF-AD-09].
- Las coordenadas se validan en el servidor (latitud ±90, longitud ±180) y el teléfono se guarda solo con dígitos [D35].

## 19. Pendientes
- Aprobación de las fases 4 a 10.
- Fase 10: cargar las tiendas reales con sus coordenadas y probar la geolocalización en producción (HTTPS).
- Email de recuperación: configurar `RESEND_API_KEY`, `EMAIL_FROM` (dominio verificado para entregar a cualquier destinatario) y `APP_URL` en `.env.local`. Sin ellas, el email solo se escribe en la consola del servidor.
- Imágenes de producto: probar la subida con `BLOB_READ_WRITE_TOKEN` configurado.
- CSP en `next.config.ts`.
- Despliegue en Vercel con Neon, Resend, Blob y Upstash, y smoke test. Requiere cuentas del usuario.
- Enlaces del pie de página, que siguen en `#`.
