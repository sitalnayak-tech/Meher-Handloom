-- ============================================================================
-- Migration: Add Admin System, Configurable Membership Benefits & Site Banners
-- Date: 2026-12-15
-- ============================================================================

-- ── UP ──────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
  id            INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(150)     NOT NULL,
  email         VARCHAR(255)     NOT NULL,
  password_hash VARCHAR(255)     NOT NULL,
  role          ENUM('super_admin', 'manager', 'support') NOT NULL DEFAULT 'super_admin',
  is_active     TINYINT(1)       NOT NULL DEFAULT 1,
  last_login    TIMESTAMP        NULL DEFAULT NULL,
  created_at    TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_admins_email (email),
  INDEX idx_admins_role_active (role, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS membership_benefits (
  id          INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  plan_code   VARCHAR(50)      NOT NULL DEFAULT 'free_lifetime',
  benefit_key VARCHAR(64)      NOT NULL,
  icon        VARCHAR(64)      NOT NULL DEFAULT 'bi-stars',
  title       VARCHAR(160)     NOT NULL,
  description VARCHAR(500)     NOT NULL,
  is_active   TINYINT(1)       NOT NULL DEFAULT 1,
  sort_order  INT(10)          NOT NULL DEFAULT 0,
  created_at  TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_membership_benefits_key (benefit_key),
  INDEX idx_membership_benefits_plan (plan_code, is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_banners (
  id         INT(10) UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  placement  VARCHAR(50)      NOT NULL DEFAULT 'hero',
  badge_text VARCHAR(120)     NULL DEFAULT NULL,
  title      VARCHAR(255)     NOT NULL,
  subtitle   VARCHAR(500)     NULL DEFAULT NULL,
  cta_text   VARCHAR(80)      NULL DEFAULT NULL,
  cta_link   VARCHAR(255)     NULL DEFAULT NULL,
  image_url  VARCHAR(500)     NOT NULL,
  is_active  TINYINT(1)       NOT NULL DEFAULT 1,
  sort_order INT(10)          NOT NULL DEFAULT 0,
  created_at TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_site_banners_placement (placement, is_active, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO membership_benefits (plan_code, benefit_key, icon, title, description, is_active, sort_order) VALUES
('free_lifetime', 'member_offers',      'bi-tag',      'Exclusive Member-Only Offers',                 'Access curated seasonal privileges and approved member-only promotions.', 1, 1),
('free_lifetime', 'birthday_benefits',  'bi-gift',     'Special Birthday Benefits',                    'Celebrate your special month with an exclusive Meher Handloom birthday privilege.', 1, 2),
('free_lifetime', 'early_access',       'bi-stars',    'Early Access to New Sambalpuri Collections',   'Preview and shop limited-batch Pasapali, Bomkai, and Bapta weaves before public release.', 1, 3),
('free_lifetime', 'festive_promotions', 'bi-sparkles', 'Exclusive Festive Promotions',                 'Priority invitations to Nuakhai, Durga Puja, Diwali, and wedding trousseau showcases.', 1, 4);

INSERT IGNORE INTO site_banners (id, placement, badge_text, title, subtitle, cta_text, cta_link, image_url, is_active, sort_order) VALUES
(1, 'hero', 'Heritage Odisha Handloom', 'Woven by Master Artisans of Sambalpur', 'Discover authentic Pasapali, Bomkai, and Bapta silk weaves crafted on traditional pit looms.', 'Shop Collections', 'pages/shop.html', 'assets/images/banners/sambalpuri-banner-2.jpg', 1, 1),
(2, 'promo', 'Festive Showcase', 'Handloom Festive & Bridal Edit', 'Curated mulberry and tussar silks celebrating centuries-old Bandhakala artistry.', 'Explore Silk Sarees', 'pages/silk-sarees.html', 'assets/images/banners/promo-sambalpuri.jpg', 1, 2),
(3, 'store_hero', 'Curated Flagship', 'The Meher Handloom Store', 'Explore Sambalpuri, Cotton and Silk sarees alongside tailored handloom dress sets.', 'Explore Store', 'pages/store.html', 'assets/images/banners/sambalpuri-banner-3.jpg', 1, 3);

-- ── DOWN (Rollback) ─────────────────────────────────────────────────────────
-- DROP TABLE IF EXISTS site_banners;
-- DROP TABLE IF EXISTS membership_benefits;
-- DROP TABLE IF EXISTS admins;
