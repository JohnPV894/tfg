CREATE TABLE IF NOT EXISTS password_resets (
  user_id INT UNSIGNED NOT NULL,
  token_hash BINARY(32) NOT NULL,
  requested_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (user_id),
  UNIQUE KEY password_resets_token (token_hash),
  CONSTRAINT password_resets_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
