-- Solo para instalaciones previas que guardan las cuentas en el esquema corebyte.
-- Detén el backend y comprueba que las tres tablas destino aún no existen.
RENAME TABLE
  corebyte.users TO corebyte_dolibar.users,
  corebyte.sessions TO corebyte_dolibar.sessions,
  corebyte.password_resets TO corebyte_dolibar.password_resets;
