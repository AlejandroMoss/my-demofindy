# Plan de desarrollo: Findy (MVP)

Estado: v1.0. Sustituye al borrador v0.1. Refleja el avance real de las fases 0 a 4.
Basado en: `mvp/functional-spec.md` v2.0, `mvp/technical-spec.md` v2.0 y `mvp/design-reference.md` v2.0.
Las referencias RF-, RN-, RNF- y D# apuntan a la especificación funcional. Las secciones "TS" apuntan a la técnica y las "DR" a la de diseño.

## 1. Objetivo y criterios de salida
El MVP está terminado cuando se cumplen todos estos criterios:
- Todos los requisitos RF, RN y RNF de la especificación funcional están implementados y verificados.
- Los flujos principales tienen tests end-to-end en verde (TS sección 16).
- `npm run lint`, `npm run typecheck`, `npm test` y `npm run build` pasan sin errores.
- La aplicación está desplegada en Vercel con base de datos, email, almacenamiento y limitación de intentos configurados.
- No hay secretos en el repositorio.

## 2. Estado general
| Fase | Estado | Resultado |
| --- | --- | --- |
| 0. Preparación | Completada | Dependencias, scripts, layout, tokens, componentes shadcn y `.env.example`. |
| 1. Datos y dominio | Completada | Esquema Prisma, migración inicial, seed, funciones de dominio y tests unitarios. |
| 2. Autenticación | Completada | Sesiones, registro, login, recuperación, cambio de contraseña, proxy y DAL. |
| 3. Catálogo público | Completada | Landing, tienda con filtros, orden y paginación, ficha y caché. |
| 4. Carrito | Implementada, pendiente de aprobación | Carrito de visitante y usuario, avisos de precio y stock, sincronización entre pestañas. |
| 5. Checkout y pedidos | Implementada, pendiente de aprobación | Pago simulado, contra reembolso, pedidos, perfil y cancelación. |
| 6. Calificaciones | Implementada, pendiente de aprobación | Calificación desde el detalle de pedido entregado. |
| 7. Administración | Implementada, pendiente de aprobación | Marcas, categorías, productos con imágenes en Blob, pedidos. |
| 8. Experiencia y accesibilidad | Implementada, pendiente de aprobación | Filtros plegables, barra de compra móvil, objetivos táctiles de 44 px. |
| 9. QA y despliegue | Parcial | Cabeceras, integración, e2e y build hechos. Despliegue pendiente. |
| 10. Búsqueda y tiendas | Implementada, pendiente de aprobación | Búsqueda por texto, disponibilidad por tienda con ubicación, WhatsApp y administración de tiendas. |

## 3. Estrategia de ejecución
Las fases se ejecutan en orden, salvo donde se indica paralelismo. Cada fase termina con sus criterios de aceptación cumplidos antes de pasar a la siguiente. Los commits se hacen solo cuando se soliciten explícitamente.

Dependencias entre fases:
```mermaid
flowchart LR
  F0["Fase 0<br/>Preparación"] --> F1["Fase 1<br/>Datos y dominio"]
  F1 --> F2["Fase 2<br/>Autenticación"]
  F2 --> F3["Fase 3<br/>Catálogo y landing"]
  F2 --> F4["Fase 4<br/>Carrito"]
  F4 --> F5["Fase 5<br/>Checkout y pedidos"]
  F5 --> F6["Fase 6<br/>Calificaciones"]
  F3 --> F7["Fase 7<br/>Administración"]
  F2 --> F7
  F6 --> F8["Fase 8<br/>Experiencia y accesibilidad"]
  F7 --> F8
  F8 --> F9["Fase 9<br/>QA y despliegue"]
```

Paralelismo: las fases 5 y 7 pueden hacerse en paralelo tras la fase 4, si trabajan dos personas. La fase 7 depende del catálogo (fase 3) y de la autenticación (fase 2), no del checkout.

## 4. Fases

### Fase 0: Preparación del proyecto (completada)
Entregado:
- Dependencias de runtime y de desarrollo instaladas. Vitest 4 y Prisma 7.10.1 en lugar de las versiones indicadas (TS sección 17).
- Scripts `typecheck`, `test`, `test:e2e`, `db:migrate`, `db:seed` y `postinstall` (genera el cliente de Prisma).
- Layout con `lang="es"` y título "Findy". Tokens `--brand`, `--success` y `--warning`.
- Componentes shadcn de DR sección 4.2 (el `button` original se conservó).
- `.env.example` y excepción en `.gitignore` para versionarlo.

### Fase 1: Datos y dominio (completada)
Entregado:
- Esquema Prisma con todas las entidades de TS sección 5 y migración inicial con restricciones CHECK y la secuencia `order_number_seq`.
- Migraciones posteriores: slug de marcas y precio del momento en el carrito, ambas con relleno de datos.
- Funciones de dominio: transiciones de pedido, número de pedido, totales, fusión y operaciones del carrito, parseo y paginación del catálogo.
- Seed idempotente: administrador desde `ADMIN_EMAIL` y `ADMIN_PASSWORD`; en desarrollo, marcas, categorías y ocho productos de demostración.
- Cliente de Prisma con el adaptador de PostgreSQL.

### Fase 2: Autenticación y control de acceso (completada)
Entregado:
- Argon2id, tokens con hash SHA-256, sesiones en base de datos con cookie y renovación en uso.
- Registro, login, logout, recuperación y restablecimiento de contraseña, y cambio de contraseña desde la cuenta.
- `proxy.ts`, DAL con `verifySession` y `requireAdmin` (404 para clientes).
- Limitación de intentos con Upstash (no-op en desarrollo, falla cerrado en producción).
- Servicio de email con Resend y transporte de desarrollo.
- Páginas `/login`, `/register`, `/forgot-password`, `/reset-password`.

Criterios verificados: RF-AU-01 a RF-AU-06 y RF-PE-05 con tests e2e. Un cliente no accede a `/admin`.

### Fase 3: Catálogo público y landing (completada)
Entregado:
- Layout público con cabecera y pie. Landing con banner fijo, categorías y destacados.
- `/shop` con filtros por categoría, marca, precio y calificación, orden y paginación de 12. Parámetros validados con Zod.
- `/shop/[slug]` con galería, valoración, precio, estado de stock y 404 para productos inexistentes o con baja lógica.
- Caché con `"use cache"` y etiqueta `products`.
- Estados de carga, vacío y error.

Nota de alcance: esta fase cubre el catálogo público de lectura. La gestión de productos y categorías desde administración es la fase 7.

Criterios verificados: RF-LP-01 a RF-LP-04, RF-TI-01 a RF-TI-04 y RF-TI-09, y baja lógica (RF-AD-03) en el listado y la ficha.

### Fase 4: Carrito (implementada, pendiente de aprobación)
Entregado:
- Carrito de visitante en `localStorage` y de usuario en `cart_items`, con una acción única (`view`, `sync`, `add`, `set`, `remove`).
- Limitación al stock, retirada de productos con baja lógica y precio vigente calculado en el servidor.
- Fusión del carrito de visitante al iniciar sesión y al registrarse (RN-05).
- Página `/cart`, contador en la cabecera, botones de compra en tarjeta y ficha, y selector de cantidad.
- Avisos por línea de cambio de precio y de stock, y aviso de cambios desde otra pestaña (RF-TI-10 a RF-TI-12).
- Bloqueo por usuario en las escrituras del carrito (RNF-06).
- Cuenta movida al grupo público, con cabecera.

Criterios verificados: RF-TI-05 a RF-TI-12, RN-02, RN-05, RN-06 y RN-10 con tests unitarios y e2e (85 unitarios y 23 e2e en verde).

Pendiente para cerrar la fase: aprobación. El enlace "Finalizar compra" llevará al checkout cuando exista la fase 5.

### Fase 5: Checkout, pedidos y perfil (implementada, pendiente de aprobación)
Objetivo: completar la compra y gestionar pedidos desde el perfil del cliente.
Tareas:
- Implementar `SimulatedPaymentProvider` con la variable `PAYMENT_SIMULATE_FAILURE` (TS sección 11).
- Implementar la Server Action `placeOrder` según TS sección 10, con revalidación de precio y stock (RN-09) y transacción con bloqueo de filas.
- Cobro simulado con tarjeta y, si falla, cancelación con restauración de stock.
- Registrar cada cambio de estado en `order_events`.
- Construir `/checkout` con dirección precargada, método de pago y aviso de cambios de stock o precio (DR 5.6).
- Pantalla de confirmación y email después del commit (RF-CH-04, D17).
- `cancelOrder` para el cliente, solo en Pendiente o Pagado (RF-PE-03).
- Perfil con datos y dirección (RF-PE-04), cambio de contraseña (RF-PE-05, interfaz), historial (RF-PE-01) y detalle de pedido (RF-PE-02), dentro del grupo público.
- Reemplazar la página provisional de `/account`.
Entregable: compra completa con tarjeta y contra reembolso, y gestión de pedidos desde el perfil.
Criterios de aceptación: RF-CH-01 a RF-CH-06, RF-PE-01 a RF-PE-05, RN-01, RN-03, RN-08 y RN-09 verificados. Un test de concurrencia demuestra que, si dos compras compiten por la última unidad, solo una se completa.

### Fase 6: Calificaciones (implementada, pendiente de aprobación)
Objetivo: que los clientes puedan calificar productos que hayan recibido.
Tareas:
- Server Action `rateProduct`: exige un pedido en estado `DELIVERED` con ese producto (D24), valida 1 a 5 estrellas, crea o actualiza la calificación y recalcula `rating_avg` y `rating_count` en la misma transacción (TS sección 9).
- Calificación en modo entrada en el detalle del pedido (RF-PE-06).
Entregable: calificaciones visibles en catálogo y filtro por calificación mínima con datos reales.
Criterios de aceptación: RF-PE-06, RN-07, D23 y D24 verificados. No se puede calificar un pedido que no esté entregado, y cambiar una calificación recalcula la media.

### Fase 7: Administración (implementada, pendiente de aprobación)
Objetivo: que los administradores gestionen catálogo y pedidos.
Tareas:
- Layout de administración con navegación lateral (DR 5.10) protegido con `requireAdmin()`.
- CRUD de marcas y categorías (RF-AD-06, RF-AD-07, D1, D2). Impedir eliminar una marca o categoría con productos asociados. Generar el slug de la marca desde el nombre.
- Listado, alta y edición de productos, incluido el flag de destacado (RF-AD-01, RF-AD-02, D5).
- Baja lógica de productos (RF-AD-03, D19).
- Subida de imágenes a Vercel Blob: JPEG, PNG o WebP, 5 MB, 8 imágenes por producto, borrado del archivo al eliminar la imagen (TS sección 13).
- Invalidar la etiqueta `products` en cada mutación de catálogo.
- Listado de pedidos con filtro por estado (RF-AD-04) y detalle.
- Cambio de estado con las transiciones permitidas (RF-AD-05, D16) y "Marcar como pagado" para contra reembolso (D25).
- La cancelación desde administración usa la misma función `cancelOrder` que el cliente.
Entregable: el administrador gestiona todo el catálogo y los pedidos.
Criterios de aceptación: RF-AD-01 a RF-AD-07, D1, D2, D19 y D25 verificados. Un cliente no puede ejecutar estas acciones ni llamando directamente a la Server Action.

### Fase 8: Experiencia, responsive y accesibilidad (implementada, pendiente de aprobación)
Objetivo: cumplir los requisitos de diseño y no funcionales de interfaz.
Tareas:
- Panel deslizante de filtros en móvil y menú móvil (DR 5.2 y 3.1).
- Barra fija de compra en móvil en la ficha (DR 5.3).
- Revisión de todas las pantallas en móvil, tablet y escritorio (DR 9).
- Revisión de contraste, foco, áreas táctiles (incluidos los botones de icono pequeños) y etiquetas (DR 10).
- Estados de error, vacío, carga y éxito en todas las pantallas (DR 7).
- Microcopy en tuteo y en español (DR 8).
Entregable: interfaz revisada y sin errores de accesibilidad básicos.
Criterios de aceptación: RNF-01, RNF-02, RNF-04 y RNF-05 verificados.

### Fase 9: QA, seguridad y despliegue (parcial: falta el despliegue)
Objetivo: dejar el MVP listo para producción.
Tareas:
- Completar los tests e2e de TS sección 16 para los flujos de compra, cancelación, calificación y administración.
- Test de concurrencia de compras (fase 5) y prueba de carga del bloqueo del carrito.
- Revisar la seguridad según TS sección 14: cookies, autorización por recurso, validación Zod, rate limit y cabeceras de seguridad en `next.config.ts`.
- Configurar Vercel con las variables de entorno, Neon, Resend, Blob y Upstash.
- Aplicar las migraciones en producción y ejecutar el seed del administrador.
- Smoke test en producción con una compra completa.
Entregable: aplicación desplegada y verificada en producción.
Criterios de aceptación: todos los tests e2e en verde, build de producción correcto y smoke test completado.

### Fase 10: Búsqueda y disponibilidad en tiendas (implementada, pendiente de aprobación)
Objetivo: que el cliente encuentre un producto rápido y sepa en qué tienda cercana está disponible, sin recorrer tiendas ni llamar a ciegas.
Tareas:
- Búsqueda por texto desde la cabecera, sobre nombre, marca y categoría (RF-TI-13).
- Disponibilidad por tienda en la ficha, con ubicación del navegador y selector de ciudad como alternativa (RF-TI-14, RF-TI-15).
- Dirección, enlace de WhatsApp con el producto y enlace de ruta en cada tienda (RF-TI-16).
- Administración de tiendas y de unidades por tienda desde la ficha de producto (RF-AD-08, RF-AD-09).
Entregable: búsqueda de producto y tiendas cercanas con disponibilidad.
Criterios de aceptación: RF-TI-13 a RF-TI-16, RF-AD-08, RF-AD-09, RN-11 y RN-12 cubiertos por pruebas unitarias, de integración y e2e.

## 5. Trazabilidad de requisitos
- Fase 2: RF-AU-01 a RF-AU-06, RF-PE-05 (acción).
- Fase 3: RF-LP-01 a RF-LP-04, RF-TI-01 a RF-TI-04, RF-TI-09.
- Fase 4: RF-TI-05 a RF-TI-08, RF-TI-10 a RF-TI-12, RN-02, RN-05, RN-06, RN-10, RNF-06.
- Fase 5: RF-CH-01 a RF-CH-06, RF-PE-01 a RF-PE-05, RN-01, RN-03, RN-08, RN-09.
- Fase 6: RF-PE-06, RN-07.
- Fase 7: RF-AD-01 a RF-AD-07.
- Fase 8: RNF-01, RNF-02, RNF-04, RNF-05.
- Fase 9: RNF-03 (verificación), seguridad y despliegue.
- Fase 10: RF-TI-13 a RF-TI-16, RF-AD-08, RF-AD-09, RN-11, RN-12.

## 6. Riesgos y mitigaciones
- Next.js 16 y Cache Components: `"use cache"` no puede leer cookies, y las rutas con datos de sesión necesitan `Suspense` o `instant = false`. Mitigación: patrón documentado en TS sección 14 y verificado con el build.
- Compatibilidad de Argon2 en Vercel: un módulo nativo puede fallar en el despliegue. Mitigación: validar el build de producción antes del despliegue y, si falla, usar una implementación en JavaScript puro.
- Concurrencia de stock: los errores solo aparecen con carga. Mitigación: test de concurrencia obligatorio en la fase 5.
- Concurrencia del carrito: resuelta con bloqueo por usuario. Pendiente de prueba de carga (fase 9).
- Pago simulado: no valida fondos ni tarjetas. Aceptable para el MVP según D12; no debe presentarse como pago real.
- Latencia de la base de datos serverless en tests: puede hacer los e2e inestables. Mitigación: base de datos dedicada a tests y esperas explícitas.
- Clientes de Prisma y Playwright: el cliente generado es ESM y no carga en el runner de Playwright. Mitigación: los tests usan `pg` directamente (TS sección 16).

## 7. Definición de hecho por fase
Una fase está terminada cuando:
- Sus tareas están implementadas y revisadas.
- Sus criterios de aceptación están verificados.
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e` y `npm run build` pasan.
- No quedan secretos en el código ni en el historial de cambios.
- Los cambios de esquema tienen su migración correspondiente.
- La especificación técnica y la de diseño reflejan lo implementado.
