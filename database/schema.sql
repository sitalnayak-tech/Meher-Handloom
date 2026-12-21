-- =============================================================
-- MEHER HANDLOOM — Complete MySQL Database Schema
-- Version: 2.0
-- Charset: utf8mb4 (full Unicode, emoji-safe)
-- =============================================================
-- IMPORTANT: Run this in phpMyAdmin or MySQL CLI.
-- Uses CREATE TABLE IF NOT EXISTS — safe to re-run.
-- =============================================================

CREATE DATABASE IF NOT EXISTS `meher_handloom`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `meher_handloom`;

-- =============================================================
-- 1. CATEGORIES
-- =============================================================
CREATE TABLE IF NOT EXISTS `categories` (
  `id`          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(100)     NOT NULL,
  `slug`        VARCHAR(120)     NOT NULL,
  `description` TEXT,
  `image`       VARCHAR(255)     DEFAULT NULL,
  `parent_id`   INT UNSIGNED     DEFAULT NULL,
  `sort_order`  TINYINT UNSIGNED DEFAULT 0,
  `is_active`   TINYINT(1)       DEFAULT 1,
  `created_at`  TIMESTAMP        DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP        DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  KEY `idx_categories_parent` (`parent_id`),
  KEY `idx_categories_active` (`is_active`),
  CONSTRAINT `fk_categories_parent`
    FOREIGN KEY (`parent_id`) REFERENCES `categories`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 2. PRODUCTS
-- =============================================================
CREATE TABLE IF NOT EXISTS `products` (
  `id`              INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `category_id`     INT UNSIGNED     NOT NULL,
  `name`            VARCHAR(255)     NOT NULL,
  `slug`            VARCHAR(280)     NOT NULL,
  `sku`             VARCHAR(50)      DEFAULT NULL,
  `description`     TEXT,
  `short_desc`      VARCHAR(500)     DEFAULT NULL,
  `fabric`          VARCHAR(100)     DEFAULT NULL,
  `color`           VARCHAR(100)     DEFAULT NULL,
  `weave_type`      VARCHAR(100)     DEFAULT NULL,
  `origin`          VARCHAR(100)     DEFAULT 'Odisha, India',
  `price`           DECIMAL(10,2)    NOT NULL,
  `original_price`  DECIMAL(10,2)    DEFAULT NULL,
  `discount_pct`    TINYINT UNSIGNED DEFAULT 0,
  `stock_qty`       INT UNSIGNED     DEFAULT 0,
  `avg_rating`      DECIMAL(3,2)     DEFAULT 0.00,
  `review_count`    INT UNSIGNED     DEFAULT 0,
  `sold_count`      INT UNSIGNED     DEFAULT 0,
  `is_active`       TINYINT(1)       DEFAULT 1,
  `is_featured`     TINYINT(1)       DEFAULT 0,
  `is_new_arrival`  TINYINT(1)       DEFAULT 0,
  `is_bestseller`   TINYINT(1)       DEFAULT 0,
  `meta_title`      VARCHAR(255)     DEFAULT NULL,
  `meta_desc`       VARCHAR(500)     DEFAULT NULL,
  `created_at`      TIMESTAMP        DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      TIMESTAMP        DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  UNIQUE KEY `uq_products_sku` (`sku`),
  KEY `idx_products_category` (`category_id`),
  KEY `idx_products_active` (`is_active`),
  KEY `idx_products_featured` (`is_featured`),
  KEY `idx_products_new` (`is_new_arrival`),
  KEY `idx_products_bestseller` (`is_bestseller`),
  KEY `idx_products_price` (`price`),
  CONSTRAINT `fk_products_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 3. PRODUCT IMAGES
-- =============================================================
CREATE TABLE IF NOT EXISTS `product_images` (
  `id`          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `product_id`  INT UNSIGNED     NOT NULL,
  `image_url`   VARCHAR(500)     NOT NULL,
  `alt_text`    VARCHAR(255)     DEFAULT NULL,
  `sort_order`  TINYINT UNSIGNED DEFAULT 0,
  `is_primary`  TINYINT(1)       DEFAULT 0,
  `created_at`  TIMESTAMP        DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_product_images_product` (`product_id`),
  KEY `idx_product_images_primary` (`product_id`, `is_primary`),
  CONSTRAINT `fk_product_images_product`
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 4. CUSTOMERS
-- =============================================================
CREATE TABLE IF NOT EXISTS `customers` (
  `id`             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`           VARCHAR(150) NOT NULL,
  `email`          VARCHAR(255) NOT NULL,
  `phone`          VARCHAR(20)  NOT NULL,
  `password_hash`  VARCHAR(255) NOT NULL,
  `is_verified`    TINYINT(1)   DEFAULT 0,
  `is_active`      TINYINT(1)   DEFAULT 1,
  `last_login`     TIMESTAMP    NULL DEFAULT NULL,
  `created_at`     TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_customers_email` (`email`),
  KEY `idx_customers_phone` (`phone`),
  KEY `idx_customers_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 5. CUSTOMER ADDRESSES
-- =============================================================
CREATE TABLE IF NOT EXISTS `customer_addresses` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id`  INT UNSIGNED NOT NULL,
  `label`        VARCHAR(50)  DEFAULT 'Home',
  `name`         VARCHAR(150) NOT NULL,
  `phone`        VARCHAR(20)  NOT NULL,
  `address1`     VARCHAR(255) NOT NULL,
  `address2`     VARCHAR(255) DEFAULT NULL,
  `city`         VARCHAR(100) NOT NULL,
  `state`        VARCHAR(100) NOT NULL,
  `pincode`      VARCHAR(10)  NOT NULL,
  `is_default`   TINYINT(1)   DEFAULT 0,
  `created_at`   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_addresses_customer` (`customer_id`),
  CONSTRAINT `fk_addresses_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 6. PASSWORD RESET TOKENS
-- =============================================================
CREATE TABLE IF NOT EXISTS `password_reset_tokens` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED NOT NULL,
  `token`       VARCHAR(100) NOT NULL,
  `token_hash`  VARCHAR(255) NOT NULL,
  `expires_at`  DATETIME     NOT NULL,
  `used_at`     TIMESTAMP    NULL DEFAULT NULL,
  `created_at`  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reset_token` (`token`),
  KEY `idx_reset_customer` (`customer_id`),
  KEY `idx_reset_expires` (`expires_at`),
  CONSTRAINT `fk_reset_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 7. CART SESSIONS
-- =============================================================
CREATE TABLE IF NOT EXISTS `cart_sessions` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_key`  VARCHAR(100) NOT NULL COMMENT 'UUID for guest carts',
  `customer_id`  INT UNSIGNED DEFAULT NULL COMMENT 'NULL for guest carts',
  `created_at`   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_session_key` (`session_key`),
  KEY `idx_cart_customer` (`customer_id`),
  CONSTRAINT `fk_cart_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 8. CART ITEMS
-- =============================================================
CREATE TABLE IF NOT EXISTS `cart_items` (
  `id`             INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `cart_id`        INT UNSIGNED     NOT NULL,
  `product_id`     INT UNSIGNED     NOT NULL,
  `qty`            TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `price_snapshot` DECIMAL(10,2)    NOT NULL COMMENT 'Price at time of adding',
  `added_at`       TIMESTAMP        DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     TIMESTAMP        DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_cart_product` (`cart_id`, `product_id`),
  KEY `idx_cart_items_cart` (`cart_id`),
  KEY `idx_cart_items_product` (`product_id`),
  CONSTRAINT `fk_cart_items_cart`
    FOREIGN KEY (`cart_id`) REFERENCES `cart_sessions`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cart_items_product`
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 9. WISHLISTS
-- =============================================================
CREATE TABLE IF NOT EXISTS `wishlists` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED NOT NULL,
  `product_id`  INT UNSIGNED NOT NULL,
  `added_at`    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_wishlist_customer_product` (`customer_id`, `product_id`),
  KEY `idx_wishlist_customer` (`customer_id`),
  CONSTRAINT `fk_wishlist_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wishlist_product`
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 10. COUPONS
-- =============================================================
CREATE TABLE IF NOT EXISTS `coupons` (
  `id`             INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  `code`           VARCHAR(50)    NOT NULL,
  `type`           ENUM('percentage','fixed') NOT NULL DEFAULT 'percentage',
  `value`          DECIMAL(8,2)   NOT NULL,
  `min_order`      DECIMAL(10,2)  DEFAULT 0.00,
  `max_discount`   DECIMAL(10,2)  DEFAULT NULL COMMENT 'Cap for percentage coupons',
  `max_uses`       INT UNSIGNED   DEFAULT NULL,
  `uses_count`     INT UNSIGNED   DEFAULT 0,
  `is_active`      TINYINT(1)     DEFAULT 1,
  `valid_from`     DATE           DEFAULT NULL,
  `valid_until`    DATE           DEFAULT NULL,
  `created_at`     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_coupons_code` (`code`),
  KEY `idx_coupons_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 11. ORDERS
-- =============================================================
CREATE TABLE IF NOT EXISTS `orders` (
  `id`              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `order_number`    VARCHAR(20)   NOT NULL,
  `customer_id`     INT UNSIGNED  DEFAULT NULL,
  `customer_name`   VARCHAR(150)  NOT NULL,
  `customer_email`  VARCHAR(255)  NOT NULL,
  `customer_phone`  VARCHAR(20)   NOT NULL,
  `shipping_name`   VARCHAR(150)  NOT NULL,
  `shipping_addr1`  VARCHAR(255)  NOT NULL,
  `shipping_addr2`  VARCHAR(255)  DEFAULT NULL,
  `shipping_city`   VARCHAR(100)  NOT NULL,
  `shipping_state`  VARCHAR(100)  NOT NULL,
  `shipping_pin`    VARCHAR(10)   NOT NULL,
  `subtotal`        DECIMAL(10,2) NOT NULL,
  `shipping_charge` DECIMAL(10,2) DEFAULT 0.00,
  `discount`        DECIMAL(10,2) DEFAULT 0.00,
  `total`           DECIMAL(10,2) NOT NULL,
  `payment_method`  ENUM('upi','card','netbanking','cod','razorpay') NOT NULL DEFAULT 'cod',
  `payment_status`  ENUM('pending','paid','failed','refunded','cod_pending') DEFAULT 'pending',
  `order_status`    ENUM('placed','confirmed','processing','shipped','out_for_delivery','delivered','cancelled','returned') DEFAULT 'placed',
  `tracking_number` VARCHAR(100)  DEFAULT NULL,
  `courier`         VARCHAR(100)  DEFAULT NULL,
  `coupon_code`     VARCHAR(50)   DEFAULT NULL,
  `coupon_discount` DECIMAL(10,2) DEFAULT 0.00,
  `notes`           TEXT          DEFAULT NULL,
  `cancelled_at`    TIMESTAMP     NULL DEFAULT NULL,
  `delivered_at`    TIMESTAMP     NULL DEFAULT NULL,
  `created_at`      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_number` (`order_number`),
  KEY `idx_orders_customer` (`customer_id`),
  KEY `idx_orders_status` (`order_status`),
  KEY `idx_orders_payment_status` (`payment_status`),
  KEY `idx_orders_created` (`created_at`),
  CONSTRAINT `fk_orders_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 12. ORDER ITEMS
-- =============================================================
CREATE TABLE IF NOT EXISTS `order_items` (
  `id`             INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `order_id`       INT UNSIGNED     NOT NULL,
  `product_id`     INT UNSIGNED     NOT NULL,
  `product_name`   VARCHAR(255)     NOT NULL COMMENT 'Snapshot at time of order',
  `product_image`  VARCHAR(500)     DEFAULT NULL,
  `product_sku`    VARCHAR(50)      DEFAULT NULL,
  `price`          DECIMAL(10,2)    NOT NULL COMMENT 'Price at time of order',
  `qty`            TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `total`          DECIMAL(10,2)    NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  KEY `idx_order_items_product` (`product_id`),
  CONSTRAINT `fk_order_items_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_product`
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 13. PAYMENTS
-- =============================================================
CREATE TABLE IF NOT EXISTS `payments` (
  `id`                   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id`             INT UNSIGNED NOT NULL,
  `razorpay_order_id`    VARCHAR(100) DEFAULT NULL,
  `razorpay_payment_id`  VARCHAR(100) DEFAULT NULL,
  `razorpay_signature`   VARCHAR(255) DEFAULT NULL,
  `amount`               DECIMAL(10,2) NOT NULL,
  `currency`             VARCHAR(5)    DEFAULT 'INR',
  `status`               ENUM('created','attempted','captured','failed','refunded') DEFAULT 'created',
  `gateway_response`     TEXT          DEFAULT NULL COMMENT 'Full gateway response JSON',
  `failure_reason`       VARCHAR(255)  DEFAULT NULL,
  `created_at`           TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  `updated_at`           TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_payments_razorpay_order` (`razorpay_order_id`),
  KEY `idx_payments_order` (`order_id`),
  KEY `idx_payments_status` (`status`),
  CONSTRAINT `fk_payments_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 14. PRODUCT REVIEWS
-- =============================================================
CREATE TABLE IF NOT EXISTS `product_reviews` (
  `id`          INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `product_id`  INT UNSIGNED     NOT NULL,
  `customer_id` INT UNSIGNED     NOT NULL,
  `order_id`    INT UNSIGNED     DEFAULT NULL COMMENT 'Links review to a purchase',
  `rating`      TINYINT UNSIGNED NOT NULL COMMENT '1-5',
  `title`       VARCHAR(255)     DEFAULT NULL,
  `review`      TEXT             NOT NULL,
  `is_approved` TINYINT(1)       DEFAULT 0,
  `is_verified` TINYINT(1)       DEFAULT 0 COMMENT 'Verified purchase',
  `helpful_count` INT UNSIGNED   DEFAULT 0,
  `created_at`  TIMESTAMP        DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  TIMESTAMP        DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_review_customer_product` (`customer_id`, `product_id`),
  KEY `idx_reviews_product` (`product_id`),
  KEY `idx_reviews_approved` (`product_id`, `is_approved`),
  CONSTRAINT `fk_reviews_product`
    FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_customer`
    FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_order`
    FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE SET NULL,
  CONSTRAINT `chk_review_rating`
    CHECK (`rating` BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 15. NEWSLETTER SUBSCRIBERS
-- =============================================================
CREATE TABLE IF NOT EXISTS `newsletter_subscribers` (
  `id`             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email`          VARCHAR(255) NOT NULL,
  `name`           VARCHAR(150) DEFAULT NULL,
  `is_active`      TINYINT(1)   DEFAULT 1,
  `source`         VARCHAR(50)  DEFAULT 'footer' COMMENT 'footer, popup, checkout',
  `subscribed_at`  TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  `unsubscribed_at` TIMESTAMP   NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_newsletter_email` (`email`),
  KEY `idx_newsletter_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 16. CONTACT ENQUIRIES
-- =============================================================
CREATE TABLE IF NOT EXISTS `contact_enquiries` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(150) NOT NULL,
  `email`      VARCHAR(255) NOT NULL,
  `phone`      VARCHAR(20)  DEFAULT NULL,
  `subject`    VARCHAR(255) NOT NULL,
  `message`    TEXT         NOT NULL,
  `status`     ENUM('new','read','replied','closed') DEFAULT 'new',
  `ip_address` VARCHAR(45)  DEFAULT NULL,
  `created_at` TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_contact_status` (`status`),
  KEY `idx_contact_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 17. CUSTOMER SUGGESTIONS (Suggestion Box)
-- =============================================================
CREATE TABLE IF NOT EXISTS `suggestions` (
  `id`             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `customer_name`  VARCHAR(150)  NOT NULL,
  `location`       ENUM(
    'Baleswar',
    'Baripada',
    'Anugul',
    'Keonjhar',
    'Bargad',
    'Bhubaneswar (Ruchika Market)'
  ) NOT NULL,
  `phone_number`   VARCHAR(15)   NOT NULL,
  `message`        TEXT          NOT NULL,
  `image_path`     VARCHAR(500)  DEFAULT NULL COMMENT 'Relative path under uploads/suggestions/',
  `image_original` VARCHAR(255)  DEFAULT NULL COMMENT 'Original filename for display',
  `status`         ENUM('new','reviewed','actioned') DEFAULT 'new',
  `ip_address`     VARCHAR(45)   DEFAULT NULL,
  `created_at`     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  `updated_at`     TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_suggestions_location` (`location`),
  KEY `idx_suggestions_status` (`status`),
  KEY `idx_suggestions_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 18. PINCODE ZONES (Delivery availability)
-- =============================================================
CREATE TABLE IF NOT EXISTS `pincode_zones` (
  `id`           INT UNSIGNED     NOT NULL AUTO_INCREMENT,
  `pincode`      VARCHAR(10)      NOT NULL,
  `city`         VARCHAR(100)     NOT NULL,
  `state`        VARCHAR(100)     NOT NULL,
  `is_serviceable` TINYINT(1)     DEFAULT 1,
  `delivery_days` TINYINT UNSIGNED DEFAULT 5,
  `created_at`   TIMESTAMP        DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pincode` (`pincode`),
  KEY `idx_pincode_serviceable` (`is_serviceable`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
-- 19. RATE LIMIT LOG (simple abuse protection)
-- =============================================================
CREATE TABLE IF NOT EXISTS `rate_limit_log` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ip_address` VARCHAR(45)  NOT NULL,
  `endpoint`   VARCHAR(100) NOT NULL,
  `hit_count`  INT UNSIGNED DEFAULT 1,
  `window_start` TIMESTAMP  DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_rate_ip_endpoint` (`ip_address`, `endpoint`),
  KEY `idx_rate_window` (`window_start`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
