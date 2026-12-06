# CoreByte

La web de CoreByte usa React y Vite. El backend usa Express y consulta el catálogo, las fotos y el stock mediante la API REST de Dolibarr.

## Desarrollo local

1. Arranca Apache y MySQL en Laragon. Configura la URL y la clave de Dolibarr en el archivo `backend/.env` a partir de `backend/.env.example`.
2. Ejecuta `npm ci` en `backend` y `frontend`. Si falta `frontend/.env`, cópialo desde `frontend/.env.example`.
3. Ejecuta `npm run dev` en cada carpeta. Abre `http://localhost:5173`. La ruta `/api/health` verifica el acceso al catálogo de Dolibarr.

### Dolibarr incluido en el repositorio

Copia la carpeta `dolibar_corebyte` al directorio web de Laragon. Desde la URL local de Dolibarr, completa el instalador con una base MySQL propia, por ejemplo `corebyte_dolibar`. Activa la API REST y genera una clave para un usuario con permisos de lectura de productos. Configura esa clave y la URL de la API en `backend/.env`.

El repositorio incluye el código y los scripts de esquema. El catálogo, los documentos y las credenciales de una instalación existente se gestionan por separado.

## Base de datos de CoreByte

CoreByte dispone de su propia base `corebyte` en el mismo servidor MySQL que Dolibarr. Aquí se guardan las cuentas y las sesiones de la tienda.

Para preparar la base en otro equipo, ejecuta lo siguiente desde una cuenta administradora de MySQL. Sustituye el valor de ejemplo por una contraseña propia y usa la misma en `backend/.env`.

```sql
CREATE DATABASE corebyte CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'corebyte_app'@'127.0.0.1' IDENTIFIED BY 'TU_CONTRASENA';
GRANT SELECT, INSERT, UPDATE, DELETE ON corebyte.* TO 'corebyte_app'@'127.0.0.1';
```

En `DB_SERVER_PUBLIC_KEY_FILE`, indica la ruta al archivo `public_key.pem` de tu servidor MySQL. Usa el archivo del servidor local para que el cliente pueda autenticar la conexión sin solicitar la clave pública a través de la red.

Ejecuta `npm run db:check` desde `backend` para verificar la conexión. El código del backend puede usar `getPool().execute(sql, parametros)` desde `src/config/db.js`. Usa una cuenta de administración para aplicar los cambios de esquema.

## Acceso de clientes

Aplica `backend/sql/001-auth.sql` en la base `corebyte` con una cuenta administradora de MySQL. La migración crea las tablas `users` y `sessions`. Después puedes crear una cuenta desde `/acceso`.

Express guarda las contraseñas con scrypt y los identificadores de sesión como hashes. Una sesión normal caduca a las 12 horas. La opción de recordar la sesión la conserva durante 30 días. Sirve la web y la API bajo el mismo sitio y usa HTTPS en producción.

### Correos de cuenta

Aplica `backend/sql/002-password-resets.sql` en la base `corebyte`. Configura SMTP y remitente en Dolibarr. El backend usa el transporte de Dolibarr a través de PHP CLI, sin guardar otra copia de las credenciales SMTP. Configura `DOLIBARR_ROOT` con la ruta local a `htdocs`, y `PHP_EXECUTABLE` si `php` no está en el PATH.

Configura `COREBYTE_PUBLIC_URL` con la URL pública de la web. Usa HTTPS al desplegar y mantén el enlace con localhost para desarrollo local. El registro envía una bienvenida. La recuperación envía un enlace de un solo uso que caduca a los 30 minutos y cierra las sesiones anteriores al cambiar la contraseña.
