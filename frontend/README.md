# Meher Handloom — Frontend

## Overview
Complete frontend for the Meher Handloom e-commerce website.

## To View Locally
1. Start XAMPP Apache
2. Open: `c`

## Important — Add the Logo
Save the official logo as: `assets/images/logo/meher-handloom-logo.png`

The site will function without it (text fallback), but the logo file is required for the final look.

## Pages
| Page | File |
|------|------|
| Homepage | `index.html` |
| Shop All | `pages/shop.html` |
| Sambalpuri Sarees | `pages/sambalpuri-sarees.html` |
| Cotton Sarees | `pages/cotton-sarees.html` |
| Silk Sarees | `pages/silk-sarees.html` |
| Dress Sets | `pages/dress-sets.html` |
| Fabrics | `pages/fabrics.html` |
| All Sarees | `pages/sarees.html` |
| Product Details | `pages/product-details.html` |
| Shopping Cart | `pages/cart.html` |
| Wishlist | `pages/wishlist.html` |
| Checkout | `pages/checkout.html` |
| Login | `pages/login.html` |
| Register | `pages/register.html` |
| Forgot Password | `pages/forgot-password.html` |
| My Account | `pages/my-account.html` |
| My Orders | `pages/my-orders.html` |
| Order Tracking | `pages/order-tracking.html` |
| About Us | `pages/about-us.html` |
| Contact Us | `pages/contact-us.html` |
| FAQs | `pages/faq.html` |
| Shipping Policy | `pages/shipping-policy.html` |
| Return & Refund | `pages/return-refund-policy.html` |
| Privacy Policy | `pages/privacy-policy.html` |
| Terms & Conditions | `pages/terms-conditions.html` |

## CSS Architecture
| File | Purpose |
|------|---------|
| `assets/css/style.css` | Main stylesheet — design tokens, components, layout |
| `assets/css/animations.css` | All animation keyframes and scroll-reveal |
| `assets/css/components.css` | Reusable UI components |
| `assets/css/responsive.css` | Responsive breakpoints |

## JavaScript Architecture
| File | Purpose |
|------|---------|
| `assets/js/main.js` | Core utilities, page loader, toast, scroll reveal |
| `assets/js/navigation.js` | Header scroll, mobile menu, search overlay |
| `assets/js/cart.js` | Cart state management (localStorage), drawer UI |
| `assets/js/wishlist.js` | Wishlist state management (localStorage) |
| `assets/js/products.js` | Product data, card renderer, quick view, recently viewed |
| `assets/js/filters.js` | Product filters, sorting, mobile filter drawer |
| `assets/js/animations.js` | Hero slider, parallax, testimonial slider |
| `assets/js/authentication.js` | Form validation, demo auth state |
| `assets/js/account.js` | Account page helpers |
| `assets/js/checkout.js` | Checkout page helpers |

## Demo Features Working
- Cart add/remove/quantity (localStorage)
- Wishlist toggle (localStorage)
- Cart drawer slide animation
- Wishlist heart animation
- Product quick view modal
- Mobile navigation drawer
- Global search overlay
- Scroll reveal animations
- Hero slider with autoplay
- Coupon code (MEHER10, ODISHA15, FIRST20, HANDLOOM)
- Order tracking UI (demo data)
- Form validation
- Toast notifications

## Demo Limitations (Require Backend)
- Real user authentication
- Actual order placement
- Real payment processing
- Product data from database
- Order history
- Password reset emails
