# Meher Handloom — Backend API

## Setup

1. Ensure XAMPP Apache + MySQL are running
2. Import the database: `database/schema.sql` then `database/seed.sql` in phpMyAdmin
3. Edit `backend/config/config.php` with your credentials (already set for XAMPP defaults)
4. Test: open `http://localhost/Meher%20Handloom/backend/api` — should return JSON

## API Base URL
```
http://localhost/Meher%20Handloom/backend
```

## Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET  | /api | No | Health check |
| GET  | /api/csrf | No | Get CSRF token |
| POST | /api/auth/register | No | Register customer |
| POST | /api/auth/login | No | Login |
| POST | /api/auth/logout | Yes | Logout |
| GET  | /api/auth/me | Yes | Current customer |
| PUT  | /api/auth/profile | Yes | Update profile |
| POST | /api/auth/forgot-password | No | Request reset link |
| POST | /api/auth/reset-password | No | Reset password |
| GET  | /api/categories | No | List categories |
| GET  | /api/categories/{slug} | No | Category details |
| GET  | /api/products | No | Products (search/filter/sort/paginate) |
| GET  | /api/products/featured | No | Featured products |
| GET  | /api/products/new-arrivals | No | New arrivals |
| GET  | /api/products/best-sellers | No | Best sellers |
| GET  | /api/products/{slug} | No | Product details |
| GET  | /api/products/{slug}/reviews | No | Product reviews |
| POST | /api/products/{slug}/reviews | Yes | Submit review |
| GET  | /api/cart | No | Get cart |
| POST | /api/cart/items | No | Add item to cart |
| PUT  | /api/cart/items/{id} | No | Update cart item qty |
| DELETE | /api/cart/items/{id} | No | Remove cart item |
| DELETE | /api/cart | No | Clear cart |
| GET  | /api/wishlist | Yes | Get wishlist |
| POST | /api/wishlist | Yes | Toggle wishlist |
| DELETE | /api/wishlist/{id} | Yes | Remove from wishlist |
| POST | /api/checkout/validate | No | Validate cart + coupon |
| POST | /api/orders | No | Place order |
| GET  | /api/orders | Yes | My orders |
| GET  | /api/orders/{number} | Yes | Order details |
| GET  | /api/orders/{number}/tracking | No | Order tracking |
| POST | /api/payments/create | No | Create Razorpay order |
| POST | /api/payments/verify | No | Verify Razorpay payment |
| POST | /api/coupons/validate | No | Validate coupon code |
| POST | /api/pincode/check | No | Delivery availability check |
| GET  | /api/addresses | Yes | Customer addresses |
| POST | /api/addresses | Yes | Add address |
| PUT  | /api/addresses/{id} | Yes | Update address |
| DELETE | /api/addresses/{id} | Yes | Delete address |
| POST | /api/suggestions | No | Submit suggestion (with optional image) |
| POST | /api/newsletter | No | Subscribe to newsletter |
| POST | /api/contact | No | Send contact message |

## Razorpay Payment Setup
1. Create a Razorpay account at https://razorpay.com
2. Get your Key ID and Key Secret from the dashboard
3. Add them to `backend/config/config.php`:
   ```php
   define('RAZORPAY_KEY_ID',     'rzp_live_YOURKEY');
   define('RAZORPAY_KEY_SECRET', 'YOURSECRET');
   ```
4. Add Razorpay checkout.js to `checkout.html`:
   ```html
   <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
   ```

## Security
- All endpoints use PDO prepared statements
- Passwords hashed with PASSWORD_BCRYPT
- Session-based authentication with HttpOnly cookies
- File uploads validated by real MIME type (not extension)
- Rate limiting on auth and suggestion endpoints
- Input sanitization on all user data
