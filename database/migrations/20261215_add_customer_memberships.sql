-- ============================================================================
-- Migration: Add Customer Memberships Table (Free Lifetime Membership)
-- Date: 2026-12-15
-- Description: Creates customer_memberships linked 1-to-1 with customers(id),
--              with unique constraints to prevent duplicate memberships and
--              flexible columns for future paid plans.
-- ============================================================================

-- ── UP ──────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customer_memberships (
  id              INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  customer_id     INT(10) UNSIGNED NOT NULL,
  membership_code VARCHAR(32)      NOT NULL,
  plan_code       VARCHAR(50)      NOT NULL DEFAULT 'free_lifetime',
  plan_name       VARCHAR(120)     NOT NULL DEFAULT 'Free Lifetime Membership',
  status          ENUM('active', 'inactive', 'expired', 'cancelled') NOT NULL DEFAULT 'active',
  date_of_birth   DATE             NULL DEFAULT NULL,
  joined_at       TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at      TIMESTAMP        NULL DEFAULT NULL,
  created_at      TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_customer_memberships_customer (customer_id),
  UNIQUE KEY uq_customer_memberships_code (membership_code),
  INDEX idx_customer_memberships_status (status),

  CONSTRAINT fk_customer_memberships_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── DOWN (Rollback) ─────────────────────────────────────────────────────────
-- DROP TABLE IF EXISTS customer_memberships;
