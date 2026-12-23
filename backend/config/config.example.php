<?php
/**
 * MEHER HANDLOOM — Configuration Template
 *
 * Copy this file to config.php for local development, or configure
 * environment variables (used automatically in Docker/Render deployments).
 * config.php is listed in .gitignore and must NEVER be committed.
 */

// ── Database ──────────────────────────────────────────────────
define('DB_HOST',    getenv('DB_HOST')    ?: 'localhost');
define('DB_PORT',    getenv('DB_PORT')    ?: '3306');
define('DB_NAME',    getenv('DB_NAME')    ?: 'meher_handloom');
define('DB_USER',    getenv('DB_USER')    ?: 'your_db_username');
define('DB_PASS',    getenv('DB_PASS')    ?: 'your_db_password');
define('DB_CHARSET', getenv('DB_CHARSET') ?: 'utf8mb4');
define('DB_SSL_CA',  getenv('DB_SSL_CA')  ?: '');

// ── Application ───────────────────────────────────────────────
define('APP_NAME',    getenv('APP_NAME')    ?: 'Meher Handloom');
define('APP_ENV',     getenv('APP_ENV')     ?: 'development'); // development | production
define('APP_DEBUG',   filter_var(getenv('APP_DEBUG') ?: 'false', FILTER_VALIDATE_BOOLEAN));
define('APP_VERSION', getenv('APP_VERSION') ?: '2.0.0');

// URL with NO trailing slash
define('APP_URL',      getenv('APP_URL')      ?: 'http://localhost/MeherHandloom/backend');
define('FRONTEND_URL', getenv('FRONTEND_URL') ?: 'http://localhost/MeherHandloom/frontend');

// ── Security ──────────────────────────────────────────────────
define('SESSION_SECRET',   getenv('SESSION_SECRET')   ?: 'replace_with_a_secure_random_string');
define('CSRF_SECRET',      getenv('CSRF_SECRET')      ?: 'replace_with_a_csrf_random_string');
define('SESSION_LIFETIME', (int)(getenv('SESSION_LIFETIME') ?: 86400));
define('ADMIN_REMEMBER_LIFETIME', (int)(getenv('ADMIN_REMEMBER_LIFETIME') ?: 31536000));
define('CUSTOMER_REMEMBER_LIFETIME', (int)(getenv('CUSTOMER_REMEMBER_LIFETIME') ?: 31536000));
define('RESET_TOKEN_TTL',  (int)(getenv('RESET_TOKEN_TTL')  ?: 3600));

// ── File Uploads ──────────────────────────────────────────────
define('UPLOAD_BASE_PATH',   dirname(__DIR__) . '/uploads/');
define('MAX_UPLOAD_SIZE',    5 * 1024 * 1024); // 5 MB
define('ALLOWED_IMAGE_MIME', ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

// ── Shipping ──────────────────────────────────────────────────
define('FREE_SHIPPING_ABOVE', 999);
define('SHIPPING_CHARGE',      99);

// ── Payment Gateway (Razorpay) ────────────────────────────────
define('RAZORPAY_KEY_ID',     getenv('RAZORPAY_KEY_ID')     ?: 'your_razorpay_key_id');
define('RAZORPAY_KEY_SECRET', getenv('RAZORPAY_KEY_SECRET') ?: 'your_razorpay_key_secret');
define('RAZORPAY_CURRENCY',   'INR');

// ── Email (PHPMailer / SMTP) ──────────────────────────────────
define('MAIL_ENABLED',   filter_var(getenv('MAIL_ENABLED') ?: 'false', FILTER_VALIDATE_BOOLEAN));
define('MAIL_HOST',      getenv('MAIL_HOST')      ?: 'smtp.gmail.com');
define('MAIL_PORT',      (int)(getenv('MAIL_PORT') ?: 587));
define('MAIL_USER',      getenv('MAIL_USER')      ?: 'noreply@meherhandloom.com');
define('MAIL_PASS',      getenv('MAIL_PASS')      ?: '');
define('MAIL_FROM',      getenv('MAIL_FROM')      ?: 'noreply@meherhandloom.com');
define('MAIL_FROM_NAME', getenv('MAIL_FROM_NAME') ?: 'Meher Handloom');

// ── Rate Limiting ─────────────────────────────────────────────
define('RATE_LIMIT_AUTH',   (int)(getenv('RATE_LIMIT_AUTH')   ?: 10));
define('RATE_LIMIT_WINDOW', (int)(getenv('RATE_LIMIT_WINDOW') ?: 300));
