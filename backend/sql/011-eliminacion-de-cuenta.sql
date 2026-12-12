ALTER TABLE corebyte_pedidos
  DROP FOREIGN KEY corebyte_pedidos_usuario_fk,
  MODIFY usuario_id INT UNSIGNED NULL,
  ADD CONSTRAINT corebyte_pedidos_cuenta_fk
    FOREIGN KEY (usuario_id) REFERENCES users(id) ON DELETE SET NULL;
