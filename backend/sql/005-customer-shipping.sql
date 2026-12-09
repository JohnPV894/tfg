CREATE TABLE IF NOT EXISTS customer_shipping (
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
  CONSTRAINT customer_shipping_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
