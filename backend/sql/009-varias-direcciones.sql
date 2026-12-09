ALTER TABLE customer_shipping ADD KEY envios_usuario (user_id);

ALTER TABLE customer_shipping
  ADD COLUMN id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ADD COLUMN predeterminada TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN usuario_predeterminado INT UNSIGNED
    GENERATED ALWAYS AS (CASE WHEN predeterminada = 1 THEN user_id END) VIRTUAL,
  ADD UNIQUE KEY envio_predeterminado_usuario (usuario_predeterminado),
  DROP PRIMARY KEY,
  ADD PRIMARY KEY (id);

UPDATE customer_shipping SET predeterminada = 1 WHERE predeterminada = 0;

ALTER TABLE corebyte_direcciones_facturacion ADD KEY facturacion_usuario (user_id);

ALTER TABLE corebyte_direcciones_facturacion
  ADD COLUMN id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ADD COLUMN predeterminada TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ADD COLUMN usuario_predeterminado INT UNSIGNED
    GENERATED ALWAYS AS (CASE WHEN predeterminada = 1 THEN user_id END) VIRTUAL,
  ADD UNIQUE KEY facturacion_predeterminada_usuario (usuario_predeterminado),
  DROP PRIMARY KEY,
  ADD PRIMARY KEY (id);

UPDATE corebyte_direcciones_facturacion
SET predeterminada = 1
WHERE datos_fiscales IS NULL OR JSON_EXTRACT(datos_fiscales, '$.predeterminada') = CAST('true' AS JSON);
