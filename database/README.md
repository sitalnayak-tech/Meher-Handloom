# Meher Handloom — Database

## Setup Instructions

1. Open **phpMyAdmin** at `http://localhost/phpmyadmin`
2. Click **Import** → choose `schema.sql` → click **Go**
3. Click **Import** again → choose `seed.sql` → click **Go**
4. Verify 19 tables were created in the `meher_handloom` database

## Tables (19 total)

| Table | Purpose |
|-------|---------|
| `categories` | Product categories (Sambalpuri, Cotton, Silk, Dress Sets, Fabrics) |
| `products` | Handloom products with pricing, stock, ratings |
| `product_images` | Product gallery images |
| `customers` | Registered customers |
| `customer_addresses` | Saved delivery addresses |
| `password_reset_tokens` | Secure password reset tokens (1-hour TTL) |
| `cart_sessions` | Guest + logged-in cart sessions |
| `cart_items` | Items in each cart session |
| `wishlists` | Customer wishlist items |
| `coupons` | Discount coupons |
| `orders` | Order records |
| `order_items` | Items per order (price snapshot) |
| `payments` | Razorpay payment records |
| `product_reviews` | Customer reviews (approved by admin) |
| `newsletter_subscribers` | Email newsletter subscriptions |
| `contact_enquiries` | Contact form submissions |
| `suggestions` | Customer Suggestion Box submissions + images |
| `pincode_zones` | Delivery availability by PIN code |
| `rate_limit_log` | Simple IP-based rate limiting |

## Seed Data
- 5 categories
- 12 products (matching the demo product data)
- 13 product images (Unsplash demo images)
- 5 coupons: MEHER10, ODISHA15, FIRST20, HANDLOOM, FLAT100
- 20 serviceable PIN codes

## Configuration
Edit `backend/config/config.php` with your actual MySQL credentials:
```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'meher_handloom');
define('DB_USER', 'root');  // XAMPP default
define('DB_PASS', '');      // XAMPP default (empty)
```
