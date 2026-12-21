<?php
/**
 * MEHER HANDLOOM — Configuration Example
 *
 * Copy this file to config.php and fill in your actual values.
 * config.php is listed in .gitignore and must NEVER be committed.
 */

// Database
define('DB_HOST',     'localhost');
define('DB_NAME',     'meher_handloom');
define('DB_USER',     'your_db_username');
define('DB_PASS',     'your_db_password');

// App
define('APP_NAME',    'Meher Handloom');
define('APP_ENV',     'development'); // development | production
define('APP_DEBUG',   true);
define('APP_URL',     'http://localhost/Meher Handloom/backend');
define('FRONTEND_URL', 'http://localhost/Meher Handloom/frontend');

// JWT / Session Secret
define('JWT_SECRET',  'replace_with_a_secure_random_string');
define('SESSION_LIFETIME', 3600); // seconds

// Email (for order confirmations, password reset, etc.)
define('MAIL_HOST',   'smtp.example.com');
define('MAIL_PORT',   587);
define('MAIL_USER',   'noreply@meherhandloom.com');
define('MAIL_PASS',   'your_email_password');
define('MAIL_FROM',   'Meher Handloom <noreply@meherhandloom.com>');

// File Upload
define('UPLOAD_PATH',  __DIR__ . '/../uploads/');
define('MAX_FILE_SIZE', 5 * 1024 * 1024); // 5MB
define('ALLOWED_IMAGE_TYPES', ['image/jpeg', 'image/png', 'image/webp']);

// Payment Gateway (configure when integrating)
define('RAZORPAY_KEY_ID',     'your_razorpay_key_id');
define('RAZORPAY_KEY_SECRET', 'your_razorpay_key_secret');
