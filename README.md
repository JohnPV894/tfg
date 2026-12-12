# CoreByte

La web de CoreByte usa React y Vite. El backend usa Express y consulta el catálogo, las fotos y el stock mediante la API REST de Dolibarr.

## Desarrollo local

1. Arranca Apache y MySQL en Laragon. Configura la URL y la clave de Dolibarr en el archivo `backend/.env` a partir de `backend/.env.example`.
2. Ejecuta `npm ci` en `backend` y `frontend`. Si falta `frontend/.env`, cópialo desde `frontend/.env.example`.
3. Ejecuta `npm run dev` en cada carpeta. Abre `http://localhost:5173`. La ruta `/api/health` verifica el acceso al catálogo de Dolibarr.

## Base de datos de CoreByte

CoreByte y Dolibarr comparten la base MySQL `corebyte_dolibar`. Las tablas `users`, `sessions` y `password_resets` guardan los datos de acceso de la tienda y `corebyte_product_reviews` guarda las valoraciones.

Para una instalación nueva, ejecuta los scripts `001-auth.sql`, `002-password-resets.sql`, `003-product-reviews.sql` y `004-product-review-titles.sql` en orden sobre `corebyte_dolibar` con una cuenta administradora. Después, crea el usuario de aplicación y concede los permisos siguientes. Usa la misma contraseña en `backend/.env` y configura `DB_NAME=corebyte_dolibar`.

```sql
CREATE USER 'corebyte_app'@'127.0.0.1' IDENTIFIED BY 'TU_CONTRASENA';
GRANT SELECT, INSERT, UPDATE, DELETE ON corebyte_dolibar.users TO 'corebyte_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON corebyte_dolibar.sessions TO 'corebyte_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON corebyte_dolibar.password_resets TO 'corebyte_app'@'127.0.0.1';
```

En `DB_SERVER_PUBLIC_KEY_FILE`, indica la ruta al archivo `public_key.pem` de tu servidor MySQL. Usa el archivo del servidor local para que el cliente pueda autenticar la conexión sin solicitar la clave pública a través de la red.

Ejecuta `npm run db:check` desde `backend` para verificar la conexión. El código del backend puede usar `getPool().execute(sql, parametros)` desde `src/config/db.js`. Usa una cuenta de administración para aplicar los cambios de esquema.

## Acceso de clientes

Las tablas de acceso se crean con `backend/sql/001-auth.sql`. Puedes crear una cuenta desde `/acceso`.

Aplica `backend/sql/006-customer-account-status.sql` en `corebyte_dolibar` antes de activar la gestión de usuarios de la tienda. Las cuentas existentes se mantienen activas. Un administrador de Dolibarr puede gestionar su estado desde Gestión CoreByte. Suspender una cuenta invalida sus sesiones y enlaces de recuperación pendientes.

Para habilitar el perfil, aplica `backend/sql/005-customer-shipping.sql`, `backend/sql/007-direcciones-y-pedidos.sql`, `backend/sql/008-datos-fiscales-de-facturacion.sql` y `backend/sql/009-varias-direcciones.sql` en orden en `corebyte_dolibar`. Cada cliente puede agregar, editar y quitar varias direcciones de envío y de facturación. Puede marcar una de cada tipo como predeterminada y elegir cualquier dirección guardada durante la compra. La migración conserva las direcciones existentes.

```sql
GRANT SELECT, INSERT, UPDATE, DELETE ON corebyte_dolibar.customer_shipping TO 'corebyte_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE, DELETE ON corebyte_dolibar.corebyte_direcciones_facturacion TO 'corebyte_app'@'127.0.0.1';
GRANT SELECT, INSERT, UPDATE ON corebyte_dolibar.corebyte_pedidos TO 'corebyte_app'@'127.0.0.1';
```

Aplica `backend/sql/010-datos-de-cuenta.sql` antes de iniciar la versión que incorpora el nick y la fecha de nacimiento. Ambos campos son opcionales. En `/perfil/mi-cuenta`, el cliente puede editar sus datos y cambiar su contraseña con la contraseña actual. El cambio conserva la sesión actual, cierra las demás e invalida los enlaces de recuperación pendientes.

Aplica `backend/sql/011-eliminacion-de-cuenta.sql` para habilitar la eliminación de cuentas desde el perfil. La migración conserva los pedidos y permite desvincularlos cuando el cliente elimina su cuenta.

La confirmación de una compra simulada requiere iniciar sesión. El backend verifica los precios y las existencias en Dolibarr y guarda una copia de los productos, el total y las direcciones del pedido. En `/perfil/pedidos`, cada cliente puede ver sus pedidos y registrar una solicitud de devolución por pedido. Las solicitudes forman parte de la demostración.

Cada compra nueva también crea un pedido en borrador en Dolibarr. En Gestión CoreByte, abre **Pedidos → Pedidos de la tienda** y busca la referencia de cliente `DEMO-…`. La tienda confirma el pedido cuando ambos registros se guardan en la base compartida.

Para habilitar la integración, activa los módulos Pedidos y Terceros en Dolibarr. Crea un usuario interno activo con permiso para crear pedidos y terceros, y asigna su nombre de usuario a `DOLIBARR_ORDER_USER`. Configura `DOLIBARR_ROOT` y, si hace falta, `PHP_EXECUTABLE`. El proceso PHP usa la conexión de Dolibarr con acceso de escritura a `corebyte_pedidos` y lectura a `users` en la base compartida.

Express guarda las contraseñas con scrypt y los identificadores de sesión como hashes. Una sesión normal caduca a las 12 horas. La opción de recordar la sesión la conserva durante 30 días. Sirve la web y la API bajo el mismo sitio y usa HTTPS en producción.

## Valoraciones de productos

El script `backend/sql/003-product-reviews.sql` usa el esquema `corebyte_dolibar`, el prefijo `llx_` para Dolibarr y la tabla `users` de la tienda. Si tu instalación usa otros nombres, ajusta las referencias del script y el nombre de la tabla en `backend/src/services/reviewService.js`.

Concede al usuario de aplicación los permisos para leer y guardar reseñas.

```sql
GRANT SELECT, INSERT, UPDATE ON corebyte_dolibar.corebyte_product_reviews TO 'corebyte_app'@'127.0.0.1';
```

Cada cliente con sesión puede guardar y editar una valoración de 1 a 5 estrellas por producto y añadir un comentario opcional. Las valoraciones y los comentarios son públicos en la ficha. Las tarjetas del catálogo muestran la media y el número de valoraciones.

## Correos de cuenta

Configura SMTP y remitente en Dolibarr. El backend usa el transporte de Dolibarr a través de PHP CLI, sin guardar otra copia de las credenciales SMTP. Configura `DOLIBARR_ROOT` con la ruta local a `htdocs`, y `PHP_EXECUTABLE` si `php` no está en el PATH.

Configura `COREBYTE_PUBLIC_URL` con la URL pública de la web. Usa HTTPS al desplegar y mantén el enlace con localhost para desarrollo local. El registro envía una bienvenida. La recuperación envía un enlace de un solo uso que caduca a los 30 minutos y cierra las sesiones anteriores al cambiar la contraseña.

## Información legal

Las páginas de aviso legal, privacidad y cookies describen la versión académica local. Antes de publicar, completa las variables públicas `VITE_LEGAL_*` en `frontend/.env` y confirma el titular, los destinatarios de datos, el correo de derechos, los plazos de conservación, los proveedores y las transferencias aplicables. Revisa las cookies y servicios externos del despliegue. Si añades almacenamiento no estrictamente necesario, configura el consentimiento antes de activarlo.

Antes de habilitar compras reales, revisa las condiciones de contratación, información de precios y entrega, desistimiento, garantías, reclamaciones, accesibilidad y seguridad de los productos. Los textos de la versión académica no describen esos servicios.
