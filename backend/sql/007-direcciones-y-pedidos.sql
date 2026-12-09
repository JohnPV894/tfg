CREATE TABLE IF NOT EXISTS corebyte_direcciones_facturacion (
  user_id INT UNSIGNED NOT NULL,
  recipient VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  address_line1 VARCHAR(160) NOT NULL,
  address_line2 VARCHAR(160) NOT NULL DEFAULT '',
  postal_code VARCHAR(20) NOT NULL,
  city VARCHAR(100) NOT NULL,
  region VARCHAR(100) NOT NULL DEFAULT '',
  country VARCHAR(80) NOT NULL,
  PRIMARY KEY (user_id),
  CONSTRAINT corebyte_facturacion_usuario_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS corebyte_pedidos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  usuario_id INT UNSIGNED NOT NULL,
  clave_confirmacion CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  correo VARCHAR(254) NOT NULL,
  direccion_envio JSON NOT NULL,
  direccion_facturacion JSON NOT NULL,
  articulos JSON NOT NULL,
  entrega VARCHAR(16) NOT NULL,
  pago VARCHAR(16) NOT NULL,
  total_centavos BIGINT UNSIGNED NOT NULL,
  creado_en DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  devolucion_solicitada_en DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY corebyte_pedidos_confirmacion (usuario_id, clave_confirmacion),
  KEY corebyte_pedidos_historial (usuario_id, id),
  CONSTRAINT corebyte_pedidos_usuario_fk FOREIGN KEY (usuario_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
