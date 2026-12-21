<?php
/**
 * MEHER HANDLOOM — API Route Definitions
 *
 * Format: $router->add(METHOD, '/path', 'Controller', 'method')
 * URL params use {name} syntax.
 */

// ── Health check ──────────────────────────────────────────────
$router->add('GET',  '/api',          'HealthController', 'index');
$router->add('GET',  '/api/csrf',     'HealthController', 'csrfToken');

// ── Auth ──────────────────────────────────────────────────────
$router->add('POST', '/api/auth/register',       'AuthController', 'register');
$router->add('POST', '/api/auth/login',          'AuthController', 'login');
$router->add('POST', '/api/auth/logout',         'AuthController', 'logout');
$router->add('GET',  '/api/auth/me',             'AuthController', 'me');
$router->add('PUT',  '/api/auth/profile',        'AuthController', 'updateProfile');
$router->add('POST', '/api/auth/forgot-password','AuthController', 'forgotPassword');
$router->add('POST', '/api/auth/reset-password', 'AuthController', 'resetPassword');

// ── Categories ────────────────────────────────────────────────
$router->add('GET',  '/api/categories',          'CategoryController', 'index');
$router->add('GET',  '/api/categories/{slug}',   'CategoryController', 'show');

// ── Products ──────────────────────────────────────────────────
$router->add('GET',  '/api/products',                      'ProductController', 'index');
$router->add('GET',  '/api/products/featured',             'ProductController', 'featured');
$router->add('GET',  '/api/products/new-arrivals',         'ProductController', 'newArrivals');
$router->add('GET',  '/api/products/best-sellers',         'ProductController', 'bestSellers');
$router->add('GET',  '/api/products/{slug}',               'ProductController', 'show');
$router->add('GET',  '/api/products/{slug}/reviews',       'ReviewController',  'index');
$router->add('POST', '/api/products/{slug}/reviews',       'ReviewController',  'store');

// ── Cart ──────────────────────────────────────────────────────
$router->add('GET',    '/api/cart',              'CartController', 'index');
$router->add('POST',   '/api/cart/items',        'CartController', 'addItem');
$router->add('PUT',    '/api/cart/items/{id}',   'CartController', 'updateItem');
$router->add('DELETE', '/api/cart/items/{id}',   'CartController', 'removeItem');
$router->add('DELETE', '/api/cart',              'CartController', 'clear');

// ── Wishlist ──────────────────────────────────────────────────
$router->add('GET',    '/api/wishlist',           'WishlistController', 'index');
$router->add('POST',   '/api/wishlist',           'WishlistController', 'toggle');
$router->add('DELETE', '/api/wishlist/{id}',      'WishlistController', 'remove');

// ── Checkout & Orders ─────────────────────────────────────────
$router->add('POST', '/api/checkout/validate',          'OrderController', 'validateCheckout');
$router->add('POST', '/api/orders',                     'OrderController', 'store');
$router->add('GET',  '/api/orders',                     'OrderController', 'index');
$router->add('GET',  '/api/orders/{number}',            'OrderController', 'show');
$router->add('GET',  '/api/orders/{number}/tracking',   'OrderController', 'tracking');

// ── Payments ──────────────────────────────────────────────────
$router->add('POST', '/api/payments/create',  'PaymentController', 'create');
$router->add('POST', '/api/payments/verify',  'PaymentController', 'verify');

// ── Coupons ───────────────────────────────────────────────────
$router->add('POST', '/api/coupons/validate', 'CouponController', 'validate');

// ── Pincode ───────────────────────────────────────────────────
$router->add('POST', '/api/pincode/check',    'PincodeController', 'check');

// ── Addresses ─────────────────────────────────────────────────
$router->add('GET',    '/api/addresses',       'AddressController', 'index');
$router->add('POST',   '/api/addresses',       'AddressController', 'store');
$router->add('PUT',    '/api/addresses/{id}',  'AddressController', 'update');
$router->add('DELETE', '/api/addresses/{id}',  'AddressController', 'destroy');

// ── Suggestions ───────────────────────────────────────────────
$router->add('POST', '/api/suggestions',       'SuggestionController', 'store');

// ── Newsletter ────────────────────────────────────────────────
$router->add('POST', '/api/newsletter',        'NewsletterController', 'subscribe');

// ── Contact ───────────────────────────────────────────────────
$router->add('POST', '/api/contact',           'ContactController', 'store');

// ── Membership ────────────────────────────────────────────────
$router->add('GET',  '/api/membership/plans',    'MembershipController', 'plans');
$router->add('GET',  '/api/membership/me',       'MembershipController', 'me');
$router->add('POST', '/api/membership/join',     'MembershipController', 'join');
$router->add('PUT',  '/api/membership/birthday', 'MembershipController', 'updateBirthday');

// ── Admin Auth & Profile ──────────────────────────────────────
$router->add('POST', '/api/admin/auth/login',    'AdminAuthController', 'login');
$router->add('POST', '/api/admin/auth/logout',   'AdminAuthController', 'logout');
$router->add('GET',  '/api/admin/auth/me',       'AdminAuthController', 'me');
$router->add('PUT',  '/api/admin/auth/profile',  'AdminAuthController', 'updateProfile');

// ── Admin Dashboard ───────────────────────────────────────────
$router->add('GET',  '/api/admin/dashboard',     'AdminDashboardController', 'overview');

// ── Admin Products & Categories ───────────────────────────────
$router->add('GET',    '/api/admin/products',              'AdminProductController', 'index');
$router->add('GET',    '/api/admin/categories',            'AdminProductController', 'categories');
$router->add('POST',   '/api/admin/products',              'AdminProductController', 'store');
$router->add('POST',   '/api/admin/products/upload-image', 'AdminProductController', 'uploadImage');
$router->add('PUT',    '/api/admin/products/{id}',         'AdminProductController', 'update');
$router->add('DELETE', '/api/admin/products/{id}',         'AdminProductController', 'destroy');

// ── Admin Orders ──────────────────────────────────────────────
$router->add('GET',  '/api/admin/orders',        'AdminOrderController', 'index');
$router->add('GET',  '/api/admin/orders/{id}',   'AdminOrderController', 'show');
$router->add('PUT',  '/api/admin/orders/{id}',   'AdminOrderController', 'updateStatus');

// ── Admin Customers ───────────────────────────────────────────
$router->add('GET',  '/api/admin/customers',             'AdminCustomerController', 'index');
$router->add('GET',  '/api/admin/customers/{id}',        'AdminCustomerController', 'show');
$router->add('PUT',  '/api/admin/customers/{id}',        'AdminCustomerController', 'update');
$router->add('PUT',  '/api/admin/customers/{id}/status', 'AdminCustomerController', 'toggleStatus');

// ── Admin Memberships & Benefits ──────────────────────────────
$router->add('GET',    '/api/admin/memberships',               'AdminMembershipController', 'index');
$router->add('PUT',    '/api/admin/memberships/{id}/status',   'AdminMembershipController', 'toggleStatus');
$router->add('GET',    '/api/admin/membership-benefits',       'AdminMembershipController', 'benefits');
$router->add('POST',   '/api/admin/membership-benefits',       'AdminMembershipController', 'storeBenefit');
$router->add('PUT',    '/api/admin/membership-benefits/{id}',  'AdminMembershipController', 'updateBenefit');
$router->add('DELETE', '/api/admin/membership-benefits/{id}',  'AdminMembershipController', 'deleteBenefit');

// ── Admin Suggestions ─────────────────────────────────────────
$router->add('GET',  '/api/admin/suggestions',             'AdminSuggestionController', 'index');
$router->add('PUT',  '/api/admin/suggestions/{id}/status', 'AdminSuggestionController', 'updateStatus');

// ── Admin Website Banners ─────────────────────────────────────
$router->add('GET',    '/api/admin/banners',              'AdminBannerController', 'index');
$router->add('POST',   '/api/admin/banners',              'AdminBannerController', 'store');
$router->add('POST',   '/api/admin/banners/upload-image', 'AdminBannerController', 'uploadImage');
$router->add('PUT',    '/api/admin/banners/{id}',         'AdminBannerController', 'update');
$router->add('DELETE', '/api/admin/banners/{id}',         'AdminBannerController', 'destroy');
