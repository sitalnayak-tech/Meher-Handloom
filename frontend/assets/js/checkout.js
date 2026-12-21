/**
 * MEHER HANDLOOM — Checkout Page JavaScript
 * Handles checkout form, order summary, payment method selection
 * NOTE: Payment integration is frontend UI only. Backend integration pending.
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initCheckoutPage();
});

function initCheckoutPage() {
  // Render order summary
  if (typeof MeherCart !== 'undefined') {
    MeherCart.renderOrderSummary();
  }

  // Redirect if cart is empty
  if (typeof MeherCart !== 'undefined' && MeherCart.items.length === 0) {
    // Allow a brief moment for cart to load from storage
    setTimeout(() => {
      if (MeherCart.items.length === 0) {
        if (typeof MeherToast !== 'undefined') {
          MeherToast.warning('Your bag is empty', 'Please add items before checkout.');
        }
        setTimeout(() => window.location.href = 'shop.html', 2000);
      }
    }, 500);
  }
}

// Payment method selection (global function used inline)
window.selectPayment = function(card, method) {
  document.querySelectorAll('.payment-method-card').forEach(c => c.classList.remove('selected'));
  card.classList.add('selected');
  const radio = card.querySelector('input[type="radio"]');
  if (radio) radio.checked = true;
};
