# Especificación funcional: Findy (MVP)

Estado: v2.1. Sustituye a la v2.0. Incorpora la búsqueda de producto y la disponibilidad en tiendas físicas (RF-TI-13 a RF-TI-16, RF-AD-08, RF-AD-09, RN-11 y RN-12).
Fuente: `provisional.md`.
Las decisiones de la sección 10 se referencian con [D#] en el texto. Las referencias [RF-], [RN-] y [RNF-] apuntan a los requisitos de este documento.

## 1. Objetivo
Findy es una tienda online que permite a los clientes explorar un catálogo de productos, comprarlos mediante carrito y checkout, y consultar su perfil y pedidos. Los administradores gestionan el catálogo, las marcas, las categorías y los pedidos.

## 2. Alcance del MVP
Módulos incluidos: landing, autenticación, tienda, búsqueda y disponibilidad en tiendas físicas, carrito, checkout, perfil de usuario y administración.

## 3. Fuera de alcance
- Reseñas escritas por los usuarios (solo calificación numérica).
- Lista de deseos, cupones y descuentos, programa de fidelidad, chat de soporte.
- Multimoneda y multiidioma (solo español y EUR).
- Gestión desde administración de los banners de la landing (son fijos en código).
- Integración real con pasarela de pago (el pago es simulado).
- Verificación de email en el registro y login social.
- Notificaciones por email distintas de la confirmación de pedido.
- Aviso de cambios de precio o stock dentro del checkout (el checkout revalida el pedido, RN-09).

## 4. Roles
- Visitante: navega la landing y la tienda, gestiona el carrito y puede registrarse.
- Cliente: todo lo del visitante, más checkout, historial de pedidos y perfil.
- Administrador: todo lo del cliente, más gestión de productos, marcas, categorías y pedidos. Acceso restringido.

## 5. Requisitos funcionales

### 5.1 Landing (RF-LP)
- RF-LP-01: Banner principal con mensaje y botón que lleva a la tienda. Contenido fijo en código [D6].
- RF-LP-02: Listado de categorías de producto. Cada categoría enlaza a la tienda filtrada por ella. Las categorías se toman de la gestión de categorías (RF-AD-07).
- RF-LP-03: Lista de productos destacados. Un producto es destacado cuando el administrador activa su indicador de destacado [D5].
- RF-LP-04: Pie con enlaces de interés.

### 5.2 Autenticación (RF-AU)
- RF-AU-01: Registro con nombre, email y contraseña. El email no puede repetirse. No requiere verificación de email [D9].
- RF-AU-02: Inicio de sesión con email y contraseña. Mensaje de error genérico si las credenciales no son válidas.
- RF-AU-03: Recuperación de contraseña. El sistema envía un enlace de restablecimiento al email registrado, sin revelar si el email existe.
- RF-AU-04: Restablecimiento de contraseña mediante enlace de un solo uso, con caducidad de 1 hora. Restablecer la contraseña cierra las sesiones abiertas.
- RF-AU-05: Cierre de sesión (no estaba en `provisional.md`; se añade por necesidad funcional).
- RF-AU-06: Si un visitante intenta acceder a una zona protegida, se le pide iniciar sesión y, tras hacerlo, se le devuelve a la página original.

### 5.3 Tienda (RF-TI)
- RF-TI-01: Listado de productos paginado, con 12 productos por página [D21].
- RF-TI-02: Filtros por categoría, rango de precio, calificación mínima y marca. Son combinables entre sí.
- RF-TI-03: Ordenación por precio, calificación y marca (alfabética), ascendente o descendente. Sin orden explícito, los productos más recientes primero.
- RF-TI-04: Detalle de producto con nombre, descripción, imágenes, precio, marca, categoría, calificación, unidades disponibles y botón de compra.
- RF-TI-05: Añadir al carrito desde el listado y desde el detalle. Si el producto ya está en el carrito, se suma la cantidad.
- RF-TI-06: Quitar un producto del carrito.
- RF-TI-07: Modificar la cantidad en el carrito. Mínimo 1 y máximo el stock disponible.
- RF-TI-08: Resumen del carrito con subtotal y total.
- RF-TI-09: Un producto sin stock se muestra como agotado y no se puede añadir al carrito [D4].
- RF-TI-10: Aviso de cambio de precio. Si el precio de un producto del carrito cambió desde que se añadió, el carrito muestra el precio anterior y el actual. El aviso aparece una vez y después el carrito usa el precio vigente [D26].
- RF-TI-11: Aviso de stock. Si el stock baja por debajo de la cantidad del carrito, la cantidad se ajusta al stock disponible. Si el producto deja de estar disponible, se retira del carrito. En ambos casos se avisa junto a la línea afectada [D27].
- RF-TI-12: Aviso entre pestañas. Si el carrito cambia en otra pestaña del mismo navegador, la página del carrito lo indica [D28].
- RF-TI-13: Búsqueda por texto desde la cabecera. Busca en el nombre del producto, la marca y la categoría, sin distinguir mayúsculas, y los resultados se combinan con los filtros de la tienda [D30].
- RF-TI-14: Disponibilidad en tiendas en la ficha de producto. Lista las tiendas activas con las unidades disponibles de ese producto, o indica "Agotado en esta tienda" [D31].
- RF-TI-15: Ubicación del cliente. El cliente puede usar la ubicación de su navegador para ver las tiendas ordenadas por distancia. Si no la concede, puede elegir una ciudad para filtrar las tiendas [D32, D33].
- RF-TI-16: Contacto y llegada. Cada tienda muestra su dirección, un enlace para escribir por WhatsApp con el nombre del producto y un enlace para ver cómo llegar [D34].

### 5.4 Carrito y checkout (RF-CH)
- RF-CH-01: Requiere sesión iniciada. El registro es obligatorio para comprar [D8].
- RF-CH-02: Dirección de envío con nombre, calle, ciudad, código postal, país y teléfono. Se precarga la dirección guardada en el perfil [D18].
- RF-CH-03: Selección de método de pago entre tarjeta (simulada) y contra reembolso [D12].
- RF-CH-04: Confirmación del pedido. Crea el pedido, descuenta el stock, vacía el carrito, envía el email de confirmación y muestra una pantalla de confirmación con el número de pedido [D17].
- RF-CH-05: Si algún producto ya no tiene stock suficiente al confirmar, el pedido no se crea y el usuario ve qué productos han cambiado.
- RF-CH-06: "Finalizar compra" lleva al checkout si hay sesión y al inicio de sesión, con retorno al checkout, si no la hay.

### 5.5 Perfil de usuario (RF-PE)
- RF-PE-01: Historial de pedidos con número, fecha, total y estado.
- RF-PE-02: Detalle de pedido con productos, cantidades, precios pagados, dirección de envío, método de pago y estado.
- RF-PE-03: Cancelación de pedido, solo en los estados Pendiente o Pagado [D15].
- RF-PE-04: Actualización de datos del perfil (nombre, teléfono y dirección de envío) [D18].
- RF-PE-05: Cambio de contraseña desde el perfil, pidiendo la contraseña actual [D22].
- RF-PE-06: Calificación de productos. Desde el detalle de un pedido en estado Entregado, el cliente puede calificar cada producto de 1 a 5 estrellas, sin texto. Puede cambiar su calificación [D23, D24].

### 5.6 Administración (RF-AD)
- RF-AD-01: Crear producto con nombre, descripción, precio, marca, categoría, stock, imágenes e indicador de destacado.
- RF-AD-02: Editar cualquier campo de un producto.
- RF-AD-03: Eliminar producto mediante baja lógica. El producto deja de mostrarse en la tienda, pero conserva su historial en los pedidos [D19].
- RF-AD-04: Listado de todos los pedidos, con filtro por estado.
- RF-AD-05: Cambio de estado de un pedido, siguiendo las transiciones de la sección 7.
- RF-AD-06: Crear, editar y eliminar marcas. Cada producto tiene una marca [D1].
- RF-AD-07: Crear, editar y eliminar categorías de un nivel, sin subcategorías [D2].
- RF-AD-08: Crear, editar y dar de baja tiendas físicas: nombre, dirección, ciudad, código postal, teléfono de WhatsApp, coordenadas (latitud y longitud) y estado activo [D35]. Una tienda inactiva no se muestra a los clientes.
- RF-AD-09: Registrar las unidades de cada producto en cada tienda activa, desde la ficha del producto. Es información para el cliente y no cambia el stock de la venta online [D31].

## 6. Reglas de negocio
- RN-01: Precios en EUR con IVA incluido. El envío es gratuito [D13, D14].
- RN-02: No se puede añadir ni confirmar más unidades que el stock disponible.
- RN-03: Cada pedido guarda una copia de nombre, precio y datos de envío vigentes en el momento de la compra. Los cambios posteriores en el producto o en el perfil no alteran pedidos existentes.
- RN-04: El rol de administrador se asigna manualmente, en base de datos o mediante seed. No puede asignarse desde la aplicación [D10].
- RN-05: El carrito del visitante se guarda en el navegador y se fusiona con el carrito del usuario al iniciar sesión o registrarse [D11]. Si el usuario tiene sesión, el carrito vive en la cuenta y el del navegador deja de usarse.
- RN-06: Un producto con baja lógica no se puede añadir al carrito ni comprar, y se retira de los carritos existentes.
- RN-07: Solo pueden calificar un producto los clientes que lo hayan comprado. La calificación es de 1 a 5 estrellas, sin texto [D3].
- RN-08: Los reembolsos se gestionan fuera del sistema [D15].
- RN-09: El precio que se cobra es el vigente en el momento de confirmar el pedido. Los avisos del carrito informan al cliente, pero el checkout revalida precio y stock antes de crear el pedido [D29].
- RN-10: Los cambios de precio y stock se avisan al cliente una vez, cuando los detecta el carrito [D26, D27].
- RN-11: La disponibilidad en tienda es informativa. No descuenta el stock de la venta online ni cambia el stock de `products`, y se actualiza a mano desde administración [D31].
- RN-12: La ubicación del cliente se usa solo en su navegador. No se guarda ni se envía al servidor [D33].

## 7. Estados del pedido
Estados: Pendiente, Pagado, Enviado, Entregado, Cancelado.
Transiciones permitidas:
- Pendiente → Pagado, Cancelado.
- Pagado → Enviado, Cancelado.
- Enviado → Entregado.
- Entregado y Cancelado son estados finales.
El cliente puede cancelar solo en Pendiente o Pagado. El administrador puede cambiar el estado siguiendo estas transiciones [D16]. En pedidos con pago contra reembolso, el administrador marca el pedido como Pagado al cobrarlo [D25].

## 8. Requisitos no funcionales
- RNF-01: Diseño responsive para móvil, tablet y escritorio [D20].
- RNF-02: Interfaz y contenidos en español [D20].
- RNF-03: Las contraseñas se almacenan cifradas (hash), nunca en texto plano.
- RNF-04: Accesibilidad básica: contraste suficiente, navegación por teclado, textos alternativos en imágenes y avisos que no dependen solo del color.
- RNF-05: Mensajes de error claros en formularios, indicando el campo afectado.
- RNF-06: Las escrituras del carrito de un mismo usuario se ejecutan en orden, de modo que dos pestañas no pierden cambios.

## 9. Supuestos
- Un único idioma (español) y una única moneda (EUR).
- Las imágenes de producto se suben como archivo desde administración, y cada producto puede tener varias [D7].
- La única notificación por email es la confirmación de pedido [D17].
- La disponibilidad en tiendas depende de que el administrador mantenga las unidades al día. La geolocalización requiere HTTPS y el permiso del cliente; sin ellos, la ficha sigue funcionando con el selector de ciudad.

## 10. Decisiones confirmadas
- D1: Las marcas son una entidad gestionada desde administración (RF-AD-06).
- D2: Las categorías se gestionan desde administración, con un solo nivel (RF-AD-07).
- D3: Calificación de 1 a 5 estrellas, solo para clientes que hayan comprado el producto, sin texto (RN-07).
- D4: Control de stock. Un producto sin stock aparece como agotado y no se puede comprar (RF-TI-09).
- D5: Los productos destacados se marcan manualmente desde administración (RF-LP-03).
- D6: Banner y contenido de la landing fijos en código para el MVP (RF-LP-01).
- D7: Cada producto puede tener varias imágenes, subidas como archivo.
- D8: El registro es obligatorio para comprar (RF-CH-01).
- D9: Sin verificación de email en el registro ni login social (RF-AU-01).
- D10: El primer administrador se crea manualmente en base de datos o mediante seed (RN-04).
- D11: El carrito de visitante persiste en el navegador y se fusiona al iniciar sesión (RN-05).
- D12: Pago simulado, con tarjeta y contra reembolso (RF-CH-03).
- D13: Envío gratuito, IVA incluido en el precio (RN-01).
- D14: Moneda EUR (RN-01).
- D15: El cliente puede cancelar en Pendiente o Pagado. Reembolsos fuera del sistema (RF-PE-03, RN-08).
- D16: Estados y transiciones de la sección 7 confirmados.
- D17: La única notificación por email es la confirmación de pedido (RF-CH-04).
- D18: Una sola dirección de envío guardada en el perfil, editable en el perfil y en el checkout (RF-CH-02, RF-PE-04).
- D19: Eliminación de productos mediante baja lógica (RF-AD-03).
- D20: Idioma español y diseño responsive obligatorio (RNF-01, RNF-02).
- D21: Paginación de 12 productos en la tienda (RF-TI-01).
- D22: El usuario puede cambiar su contraseña desde el perfil (RF-PE-05).
- D23: Solo pueden calificar los clientes que hayan comprado el producto, y la calificación se hace desde el detalle del pedido (RF-PE-06).
- D24: Un producto solo se puede calificar cuando el pedido está en estado Entregado (RF-PE-06).
- D25: En pago contra reembolso, el administrador marca el pedido como Pagado al cobrarlo (RF-AD-05).
- D26: Cambio de precio. El carrito muestra el precio anterior y el actual, avisa una vez y guarda el precio vigente (RF-TI-10).
- D27: Cambio de stock. La cantidad se ajusta al stock, o el producto se retira si ya no está disponible, con aviso junto a la línea (RF-TI-11).
- D28: Cambios desde otra pestaña. La página del carrito avisa cuando otra pestaña lo modifica (RF-TI-12).
- D29: El pedido se cobra al precio vigente al confirmar, y el checkout revalida precio y stock (RN-09).
- D30: Búsqueda por texto desde la cabecera, sobre nombre, marca y categoría (RF-TI-13).
- D31: La disponibilidad por tienda es informativa y separada del stock online (RF-TI-14, RF-AD-09, RN-11).
- D32: La ubicación se obtiene con la geolocalización del navegador, con selector de ciudad como alternativa (RF-TI-15).
- D33: La ubicación del cliente no se guarda ni se envía al servidor (RF-TI-15, RN-12).
- D34: Contacto por WhatsApp con mensaje prellenado y enlace de ruta de Google Maps (RF-TI-16).
- D35: Las coordenadas de cada tienda se introducen a mano en administración (RF-AD-08).
- D36: Con ubicación, las tiendas se ordenan por distancia. Sin ella, por ciudad y nombre (RF-TI-15).
