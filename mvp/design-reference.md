# Referencia de diseño: Findy (MVP)

Estado: v2.0. Sustituye a la v1.0. Refleja lo implementado en las fases 0 a 4 y los cambios respecto a la v1.0.
Basada en: `mvp/functional-spec.md` v2.0 y `mvp/technical-spec.md` v2.0.

## 1. Principios
- Compra sin fricción: el camino de tienda, carrito, checkout y confirmación requiere el mínimo de pasos y campos.
- Claridad de estado: precio, stock y estado del pedido se muestran con texto, no solo con color.
- Avisos concretos: un aviso dice qué cambió y en qué producto, junto a ese producto.
- Consistencia: componentes de shadcn/ui y tokens del tema, sin estilos ad hoc.
- Mobile-first: se diseña primero para móvil y se amplía a tablet y escritorio.
- Español neutro y tuteo en toda la interfaz.

## 2. Tokens visuales

### 2.1 Base
Tema de shadcn con base neutra (`app/globals.css`, estilo base-nova): fondo blanco, texto casi negro, radio `0.625rem` y `--ring` para el foco.

### 2.2 Color
- Primario (botones principales): el primario neutro del tema.
- Acento de marca: `--brand` `oklch(0.55 0.2 260)` con texto blanco. Clase `text-brand`, `bg-brand`.
- Éxito: `--success` `oklch(0.6 0.15 150)`. Aviso: `--warning` `oklch(0.75 0.15 75)` con texto oscuro (`bg-warning/20` para los avisos del carrito).
- Destructivo: `--destructive` del tema (agotado, errores, eliminar).
- Contraste mínimo WCAG AA en todo el texto.

### 2.3 Tipografía
- Geist Sans para todo el texto; Geist Mono para números de pedido.
- Títulos de página `text-2xl md:text-3xl font-semibold`; títulos de sección `text-lg font-semibold`; precios `text-lg font-semibold` en tarjetas y `text-3xl font-bold` en la ficha.

### 2.4 Espaciado, bordes y formatos
- Espaciado en múltiplos de 4 px. Contenedor `max-w-7xl mx-auto px-4 md:px-6`.
- Tarjetas `rounded-lg border`.
- Precio: `12,50 €` (formato `es-ES`). Fecha: `6 dic 2026`. Valoración: `4,5 (12)`.
- Imágenes de producto 1:1 con `object-cover`. Sin imagen, un placeholder neutro con el icono de paquete.

## 3. Layout global

### 3.1 Cabecera (implementada)
- Izquierda: logotipo "Findy" en texto con el acento de marca. Centro (escritorio): enlace "Tienda" y enlaces de categoría.
- Derecha: contador del carrito (icono y número, enlace a `/cart`), y el menú de cuenta: "Iniciar sesión" y "Registrarse" sin sesión; "Mi cuenta", "Administración" (solo administradores) y "Cerrar sesión" con sesión.
- La cabecera es fija (`sticky`), con borde inferior.
- Móvil: la navegación de categorías se oculta; "Tienda" y el carrito siguen visibles. El menú deslizante queda para la fase 8.
- Las partes que dependen de la sesión o del catálogo cargan dentro de `Suspense`, para que la cabecera se muestre al instante.

### 3.2 Pie (implementado)
Tres columnas (Ayuda, Findy, Legal) apiladas en móvil. Los enlaces de páginas que aún no existen apuntan a `#` hasta que tengan contenido (pendiente de confirmar).

### 3.3 Avisos y notificaciones
- Confirmación breve con toast (`react-hot-toast`, abajo al centro): "Producto añadido al carrito".
- Si al añadir hay avisos de stock o precio, el toast de error muestra su texto.
- Errores de formulario bajo cada campo, con `aria-invalid` y `aria-describedby`. Un resumen con `role="alert"` si hay error general.

## 4. Componentes

### 4.1 De shadcn/ui en uso
- `Button` (variantes default, outline, ghost; tamaños default, sm, lg, icon), `buttonVariants` para enlaces con aspecto de botón.
- `Input`, `Label`, `Card`, `Badge`, `Alert`, `Skeleton`.
- Pendientes de uso: `Sheet`, `Dialog`, `Table`, `Select`, `Pagination` (la paginación se hace con enlaces propios), `Switch`, `Separator`.

### 4.2 Componentes de negocio
- `AuthCard`: tarjeta centrada de hasta 448 px para los formularios de cuenta.
- `FormField`: etiqueta, campo y error asociados. `FormMessage`: aviso de estado con tono de error o de confirmación.
- `ProductCard`: imagen 1:1, marca, nombre, valoración, precio y `AddToCartButton`. La etiqueta de agotado aparece sobre la imagen.
- `StockBadge`: "En stock", "Últimas unidades" (1 a 3) o "Agotado", con texto y color.
- `PriceTag`: precio formateado; opcionalmente grande.
- `RatingStars`: estrellas de solo lectura, con "Sin valoraciones" si no hay datos.
- `ProductImage`: imagen o placeholder.
- `ShopFilters`: campos de filtro dentro de un formulario GET (categoría, marca, precio, calificación mínima).
- `Pagination`: anterior y siguiente con la página actual; conserva filtros y orden.
- `ProductGridSkeleton`: carga con la misma forma que las tarjetas.
- `CartCount`: contador de la cabecera.
- `AddToCartButton`: añade una unidad o la cantidad elegida; se deshabilita si no hay stock.
- `QuantityStepper`: botones − y + con valor, límites de 1 y del stock.
- `ProductPurchase`: selector de cantidad y botón de añadir en la ficha.
- `CartView`: lista de líneas, avisos, resumen y enlace de compra.
- `SiteHeader`, `SiteFooter`.

## 5. Pantallas

### 5.1 Landing (`/`)
- Banner fijo a ancho completo con titular, subtítulo y botón "Ver la tienda" en el acento de marca. Altura de 320 px en móvil y 420 px en escritorio.
- "Explora por categoría": tarjetas de categoría (dos columnas en móvil, cuatro en escritorio).
- "Destacados": cuatro tarjetas de producto. "Ver toda la tienda" como enlace.

### 5.2 Tienda (`/shop`)
- Escritorio: panel de filtros a la izquierda (256 px) y resultados a la derecha.
- Móvil: filtros apilados encima del listado. El panel deslizante queda para la fase 8.
- Barra superior: número de productos, selector "Ordenar por" y botón "Aplicar" (también aplica los filtros).
- Filtros: categoría (opción "Todas" incluida), marca (casillas), precio mínimo y máximo, calificación mínima (opción "Cualquiera" incluida) y "Limpiar filtros".
- Cuadrícula de tarjetas: dos columnas en móvil, tres en tablet, cuatro en escritorio.
- Paginación de 12 con "Anterior", "Siguiente" y "Página X de Y".
- Sin resultados: "No hay productos con estos filtros." y enlace para limpiar.

### 5.3 Ficha de producto (`/shop/[slug]`)
- Escritorio: galería a la izquierda e información a la derecha. Móvil: galería arriba.
- Información: marca enlazada, nombre, valoración, precio con "IVA incluido · Envío gratuito", estado de stock y unidades disponibles, selector de cantidad y botón "Añadir al carrito".
- Producto agotado: "Sin stock" en el botón y "Sin unidades disponibles".
- Descripción debajo de la información.
- Barra fija de compra en móvil: pendiente, fase 8.

### 5.4 Carrito (`/cart`)
- Lista de líneas: imagen, nombre (enlace a la ficha), precio unitario, selector de cantidad, subtotal de línea y botón para eliminar.
- Avisos (con fondo ámbar suave y texto de estado):
  - Debajo de la línea afectada: "Solo quedan N unidades de X.", "X ya no está disponible." y "El precio de X ha cambiado de A a B."
  - Arriba, cuando el producto ya no está en el carrito.
  - Arriba, "Tu carrito se ha actualizado en otra pestaña." si otra pestaña lo modificó y no hay una acción propia posterior.
- Resumen: subtotal, envío gratuito, total, "IVA incluido" y botón "Finalizar compra". Sin sesión, el botón lleva a iniciar sesión con retorno al checkout.
- Carrito vacío: "Tu carrito está vacío" y enlace a la tienda.
- Estado de carga: esqueleto de tres líneas.

### 5.5 Autenticación (`/login`, `/register`, `/forgot-password`, `/reset-password`)
- Tarjeta centrada con título, campos, botón principal y enlace cruzado.
- Login: aviso de éxito tras restablecer la contraseña; enlace "¿Olvidaste tu contraseña?".
- Registro: nombre, email y contraseña; "Mínimo 8 caracteres." bajo el campo de contraseña. Conserva el carrito de visitante.
- Recuperación: confirmación genérica tras enviar.
- Restablecimiento: nueva contraseña y repetición; si el enlace no es válido, aviso con enlace a "Solicitar otro enlace".

### 5.6 Checkout (`/checkout`, fase 5)
- Dos bloques: "Dirección de envío" (precargada) y "Método de pago" (tarjeta simulada o contra reembolso), con resumen del pedido.
- Aviso destructivo sobre el botón si el stock o el precio han cambiado desde el carrito.
- Pendiente de implementar.

### 5.7 Confirmación (`/checkout/confirmation/[orderNumber]`, fase 5)
Icono de éxito, "¡Gracias por tu pedido!", número de pedido y botones "Ver mi pedido" y "Seguir comprando".

### 5.8 Cuenta (`/account`)
- Dentro del layout público, con cabecera y pie.
- Provisional hasta la fase 5: nombre, email, cambio de contraseña y cierre de sesión.
- Fase 5: navegación de cuenta con "Mi perfil", "Mis pedidos" y "Cambiar contraseña"; datos del perfil y dirección.

### 5.9 Mis pedidos y detalle (fase 5 y 6)
- Lista con número, fecha, total y estado (`OrderStatusBadge`). Móvil: tarjetas.
- Detalle con líneas, dirección, pago, total, "Cancelar pedido" (solo Pendiente o Pagado, con confirmación) y calificación de productos entregados (fase 6).

### 5.10 Administración (`/admin/*`, fase 7)
- Navegación lateral: Productos, Marcas, Categorías y Pedidos. Provisional hoy: solo muestra la sesión.

## 6. Estados de pedido
- Pendiente: badge ámbar. Pagado: badge de acento. Enviado: azul claro. Entregado: verde. Cancelado: destructivo.
- El texto siempre acompaña al color.

## 7. Estados de interfaz
- Carga: esqueletos con la forma del contenido final. Los botones de acción muestran el estado de espera y se deshabilitan.
- Vacío: mensaje breve y una acción.
- Error de servidor: mensaje genérico, sin detalles técnicos. La página pública ofrece "Reintentar".
- Error de campo: mensaje bajo el campo con `aria-invalid`.
- Deshabilitado: opacidad reducida, con explicación visible cuando el motivo no es obvio ("Sin stock").

## 8. Microcopy
- Tuteo y tono cercano: "Tu carrito", "Tus pedidos".
- Botones con verbo: "Añadir al carrito", "Finalizar compra", "Confirmar pedido", "Cancelar pedido".
- Errores que indican qué hacer: "La contraseña debe tener al menos 8 caracteres".
- Avisos que dicen qué cambió: "El precio de X ha cambiado de A a B."; "Solo quedan N unidades de X."
- Credenciales incorrectas: "Email o contraseña incorrectos." (sin revelar cuál falla).

## 9. Responsive
- Móvil (menos de 768 px): una columna. Filtros apilados encima del listado. Navegación de categorías oculta.
- Tablet (768 a 1023 px): tienda con tres columnas.
- Escritorio (1024 px o más): filtros fijos en la tienda y resumen lateral en el carrito y el checkout.
- Pendiente (fase 8): panel deslizante de filtros, menú móvil y barra fija de compra.

## 10. Accesibilidad
- Contraste WCAG AA. Foco visible con `--ring`. Áreas táctiles de al menos 44 px en móvil, con la excepción de los botones de icono pequeños, que se revisan en la fase 8.
- Campos con etiqueta asociada. Errores anunciados con `aria-describedby`.
- Avisos del carrito con `role="status"`. El contador de cantidad tiene `aria-live="polite"`.
- Imágenes con texto alternativo; las decorativas con `aria-hidden`.
- Los estados no dependen solo del color: los avisos llevan texto.
- Pendiente (fase 8): revisión completa con herramientas de accesibilidad.

## 11. Ajustes del proyecto
- Hecho: `lang="es"` y título "Findy" en el layout raíz (fase 0).
- Hecho: la landing vive en `app/(public)/page.tsx`; el placeholder de la raíz se eliminó.
- Hecho: el pie no muestra el año, porque una fecha dinámica impide el prerender.

## 12. Decisiones de diseño
- Aprobadas: acento azul y paleta de estados (2.2), logotipo en texto (3.1), pie con enlaces `#` (3.2), tuteo (8) y barra fija de compra en móvil como pendiente de la fase 8 (9).
- Cambios respecto a la v1.0: la tienda en móvil usa filtros apilados en lugar de panel deslizante; los botones de compra de tarjetas y ficha usan `AddToCartButton`; los avisos del carrito se muestran por línea.
- Pendiente de confirmar: si el panel de filtros en móvil vuelve a ser un panel deslizante en la fase 8.
