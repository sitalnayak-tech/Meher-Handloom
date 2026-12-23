-- ============================================================================
-- Migration: Add Persistent Customer Remember Tokens Table
-- Date: 2026-12-23
-- Compatible with TiDB Cloud & MariaDB/MySQL (XAMPP)
-- ============================================================================

CREATE TABLE IF NOT EXISTS customer_remember_tokens (
  id           BIGINT(20) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id  INT(10) UNSIGNED NOT NULL,
  token_hash   CHAR(64)         NOT NULL,
  user_agent   VARCHAR(255)     NULL DEFAULT NULL,
  created_at   TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at TIMESTAMP        NULL DEFAULT NULL,
  expires_at   TIMESTAMP        NOT NULL,
  revoked_at   TIMESTAMP        NULL DEFAULT NULL,
  UNIQUE KEY uq_customer_remember_token_hash (token_hash),
  INDEX idx_customer_remember_customer_id (customer_id),
  INDEX idx_customer_remember_expires (expires_at, revoked_at),
  CONSTRAINT fk_customer_remember_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
