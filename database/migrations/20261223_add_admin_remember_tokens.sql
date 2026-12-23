-- ============================================================================
-- Migration: Add Persistent Admin Remember Tokens Table
-- Date: 2026-12-23
-- Compatible with TiDB Cloud & MariaDB/MySQL (XAMPP)
-- ============================================================================

CREATE TABLE IF NOT EXISTS admin_remember_tokens (
  id           BIGINT(20) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  admin_id     INT(10) UNSIGNED NOT NULL,
  token_hash   CHAR(64)         NOT NULL,
  user_agent   VARCHAR(255)     NULL DEFAULT NULL,
  created_at   TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at TIMESTAMP        NULL DEFAULT NULL,
  expires_at   TIMESTAMP        NOT NULL,
  revoked_at   TIMESTAMP        NULL DEFAULT NULL,
  UNIQUE KEY uq_admin_remember_token_hash (token_hash),
  INDEX idx_admin_remember_admin_id (admin_id),
  INDEX idx_admin_remember_expires (expires_at, revoked_at),
  CONSTRAINT fk_admin_remember_admin
    FOREIGN KEY (admin_id) REFERENCES admins(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
