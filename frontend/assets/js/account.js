/**
 * MEHER HANDLOOM — Account Page JavaScript
 * Connected to backend: profile, orders, addresses.
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initAccountNav();
  loadUserProfile();
  initOrdersPage();
  initOrderTracking();
  initAddressPage();
});

function initAccountNav() {
  const currentPage = window.location.pathname.split('/').pop()?.split('?')[0];
  document.querySelectorAll('.account-nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href && href.includes(currentPage)) link.classList.add('active');
  });
}

/* ============================================================
   LOAD PROFILE
   ============================================================ */
async function loadUserProfile() {
  const user = JSON.parse(localStorage.getItem('meher_user') || 'null');
  if (!user?.loggedIn) return;

  // Update UI with cached data immediately
  document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = user.name);
  document.querySelectorAll('[data-user-email]').forEach(el => el.textContent = user.email);

  const avatarEl = document.querySelector('.account-avatar');
  if (avatarEl) avatarEl.textContent = (user.name || 'C')[0].toUpperCase();

  document.getElementById('accountUserName') &&
    (document.getElementById('accountUserName').textContent = user.name);
  document.getElementById('accountUserEmail') &&
    (document.getElementById('accountUserEmail').textContent = user.email);
  document.getElementById('welcomeName') &&
    (document.getElementById('welcomeName').textContent = user.name.split(' ')[0]);
  document.getElementById('dashWishlistCount') &&
    (document.getElementById('dashWishlistCount').textContent = MeherWishlist.count());

  // Refresh from API
  if (window.MeherAPI) {
    try {
      const res = await MeherAPI.auth.me();
      if (res.ok && res.data.success) {
        const customer = res.data.data.customer;
        localStorage.setItem('meher_user', JSON.stringify({
          ...user,
          name:  customer.name,
          email: customer.email,
        }));
      }
    } catch {}
  }
}

/* ============================================================
   ORDERS PAGE
   ============================================================ */
async function initOrdersPage() {
  const container = document.getElementById('ordersListContainer');
  if (!container) return;

  container.innerHTML = `<div class="text-center py-8"><div class="skeleton" style="height:120px;border-radius:12px;margin-bottom:1rem;"></div><div class="skeleton" style="height:120px;border-radius:12px;"></div></div>`;

  if (!window.MeherAPI) return;

  const res = await MeherAPI.orders.list();

  if (!res.ok || !res.data.success) {
    container.innerHTML = `<div class="text-center py-8" style="color:var(--color-text-muted);">Could not load orders. Please try again.</div>`;
    return;
  }

  const orders = res.data.data?.orders || [];

  if (!orders.length) {
    container.innerHTML = `
      <div class="text-center py-10">
        <i class="bi bi-bag" style="font-size:3rem;color:var(--color-beige-dark);display:block;margin-bottom:1rem;"></i>
        <p style="color:var(--color-text-muted);margin-bottom:1.5rem;">You haven't placed any orders yet.</p>
        <a href="shop.html" class="btn btn-primary"><i class="bi bi-bag"></i> Start Shopping</a>
      </div>`;
    return;
  }

  container.innerHTML = orders.map(order => `
    <div class="order-card">
      <div class="order-card-header">
        <div>
          <div class="order-id">#${order.order_number}</div>
          <div class="order-date">Placed on ${new Date(order.created_at).toLocaleDateString('en-IN', { year:'numeric', month:'long', day:'numeric' })}</div>
        </div>
        <span class="order-status status-${order.order_status}">${order.order_status.replace(/_/g, ' ')}</span>
      </div>
      <div class="order-card-footer">
        <div class="order-total">${MeherUtils.formatPrice(order.total)}</div>
        <div class="d-flex gap-2 flex-wrap">
          <a href="order-tracking.html?order=${order.order_number}" class="btn btn-sm btn-outline">
            <i class="bi bi-geo-alt"></i> Track
          </a>
          <span style="font-size:0.8rem;color:var(--color-text-muted);align-self:center;">${order.item_count} item${order.item_count !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </div>
  `).join('');
}

/* ============================================================
   ORDER TRACKING PAGE
   ============================================================ */
async function initOrderTracking() {
  const trackBtn = document.getElementById('trackOrderBtn');
  if (!trackBtn) return;

  // Pre-fill from URL
  const url     = new URLSearchParams(window.location.search);
  const orderNo = url.get('order');
  if (orderNo) {
    document.getElementById('trackOrderId') && (document.getElementById('trackOrderId').value = orderNo);
    await performTracking(orderNo);
  }

  trackBtn.addEventListener('click', async () => {
    const id = document.getElementById('trackOrderId')?.value.trim();
    if (!id) {
      MeherToast.error('Enter Order ID', 'Please enter your order number.');
      return;
    }
    await performTracking(id);
  });
}

async function performTracking(orderNumber) {
  if (!window.MeherAPI) return showTracking(); // demo fallback

  const res = await MeherAPI.orders.tracking(orderNumber);
  if (!res.ok || !res.data.success) {
    MeherToast.error('Order Not Found', res.data.message || 'Please check your order number.');
    return;
  }

  const { order, timeline } = res.data.data;
  const result = document.getElementById('trackingResult');
  if (!result) return showTracking();

  // Build timeline HTML
  const timelineHTML = timeline.map(step => `
    <div class="timeline-item ${step.completed ? 'completed' : ''} ${step.active ? 'active' : ''}">
      <div class="timeline-dot">
        ${step.completed ? '<i class="bi bi-check2"></i>' : ''}
        ${step.active ? '<i class="bi bi-' + (step.status === 'shipped' ? 'truck' : 'circle-fill') + '"></i>' : ''}
      </div>
      <div class="timeline-title">${step.label}</div>
      <div class="timeline-desc">${step.active ? 'Current status' : (step.completed ? 'Completed' : 'Pending')}</div>
    </div>`).join('');

  result.style.display = '';
  result.querySelector('.order-timeline') && (result.querySelector('.order-timeline').innerHTML = timelineHTML);

  // Update order header
  const orderNum = result.querySelector('[data-order-number]');
  if (orderNum) orderNum.textContent = order.order_number;

  MeherToast.success('Order Found', `Showing tracking for order #${order.order_number}`);
  result.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showTracking() {
  // Demo fallback
  document.getElementById('trackingResult').style.display = '';
  MeherToast.success('Order Found', 'Showing demo tracking data.');
  document.getElementById('trackingResult').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ============================================================
   NEWSLETTER form (homepage + all pages)
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('newsletterForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailInput = e.target.querySelector('[name="email"]');
    const email = emailInput?.value?.trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      MeherToast.error('Invalid email', 'Please enter a valid email address.');
      return;
    }

    const btn = e.target.querySelector('[type="submit"]');
    if (btn) { btn._orig = btn.innerHTML; btn.disabled = true; btn.innerHTML = '…'; }

    if (window.MeherAPI) {
      const res = await MeherAPI.newsletter.subscribe({ email, source: 'footer' });
      MeherToast[res.ok ? 'success' : 'error'](
        res.ok ? 'Subscribed!' : 'Error',
        res.data.message || (res.ok ? 'Thank you!' : 'Please try again.')
      );
    } else {
      MeherToast.success('Subscribed!', "Thank you for subscribing!");
    }

    if (btn) { btn.disabled = false; btn.innerHTML = btn._orig; }
    if (res?.ok) e.target.reset();
  });
});

/* ============================================================
   CONTACT FORM
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('contactForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('[type="submit"]');
    if (btn) { btn._orig = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span>Sending…</span>'; }

    const data = {
      name:    e.target.querySelector('[name="name"]')?.value.trim(),
      email:   e.target.querySelector('[name="email"]')?.value.trim(),
      phone:   e.target.querySelector('[name="phone"]')?.value.trim() || '',
      subject: e.target.querySelector('[name="subject"]')?.value.trim(),
      message: e.target.querySelector('[name="message"]')?.value.trim(),
    };

    let res;
    if (window.MeherAPI) {
      res = await MeherAPI.contact.send(data);
    }

    if (btn) { btn.disabled = false; btn.innerHTML = btn._orig; }

    if (!res || res.ok) {
      btn.innerHTML = '<i class="bi bi-check2"></i> Message Sent!';
      btn.style.background = 'var(--color-success)';
      MeherToast.success('Message Sent!', 'We will get back to you within 24 hours.');
      setTimeout(() => { e.target.reset(); btn.innerHTML = btn._orig; btn.style.background = ''; }, 3000);
    } else {
      MeherToast.error('Send Failed', res.data.message || 'Please try again.');
    }
  });
});

/* ============================================================
   PINCODE CHECKER — connected to backend
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('checkPincodeBtn')?.addEventListener('click', async () => {
    const pinInput = document.getElementById('pincodeInput');
    const result   = document.getElementById('pincodeResult');
    const pin      = pinInput?.value.trim();

    if (!pin || !/^\d{6}$/.test(pin)) {
      if (result) {
        result.style.display = 'flex';
        result.innerHTML = '<span style="color:var(--color-error);"><i class="bi bi-exclamation-circle me-1"></i>Please enter a valid 6-digit PIN code.</span>';
      }
      return;
    }

    if (result) result.innerHTML = '<span>Checking…</span>';
    result.style.display = 'flex';

    if (window.MeherAPI) {
      const res = await MeherAPI.pincode.check(pin);
      if (result) {
        const data = res.data?.data;
        if (res.ok && data?.serviceable) {
          result.innerHTML = `<i class="bi bi-check-circle-fill me-1" style="color:var(--color-success);"></i> ${data.message}`;
        } else {
          result.innerHTML = `<i class="bi bi-x-circle-fill me-1" style="color:var(--color-error);"></i> ${data?.message || 'Delivery not available.'}`;
        }
      }
    } else {
      if (result) result.innerHTML = `<i class="bi bi-check-circle-fill me-1"></i> Delivery available in 4–6 business days.`;
    }
  });
});

/* ============================================================
   ADDRESS PAGE
   ============================================================ */
async function initAddressPage() {
  const container = document.getElementById('addressListContainer');
  if (!container || !window.MeherAPI) return;

  const user = JSON.parse(localStorage.getItem('meher_user') || 'null');
  if (!user?.loggedIn) return;

  const res = await MeherAPI.addresses.list();
  if (!res.ok || !res.data.success) return;

  const addresses = res.data.data?.addresses || [];
  window.__meherAddresses = addresses;

  const countEl = document.getElementById('dashAddressesCount');
  if (countEl) countEl.textContent = addresses.length;

  if (!addresses.length) {
    container.innerHTML = `<p style="color:var(--color-text-muted);">No saved addresses yet.</p>`;
    return;
  }

  container.innerHTML = addresses.map(addr => `
    <div class="p-4" style="border:1px solid ${addr.is_default ? 'var(--color-gold)' : 'var(--color-beige)'};border-radius:12px;margin-bottom:1rem;background:#fff;">
      <div class="d-flex justify-content-between align-items-start gap-3 flex-wrap">
        <div>
          <div class="d-flex align-items-center gap-2 flex-wrap" style="font-weight:600;">
            <span>${addr.name}</span>
            <span class="pill pill-gold">${addr.label || 'Home'}</span>
            ${addr.is_default ? '<span class="badge bg-success-subtle text-success border border-success-subtle" style="font-size:0.7rem;">Default</span>' : ''}
          </div>
          <div style="font-size:0.85rem;color:var(--color-text-muted);margin-top:0.5rem;">
            ${addr.address1}${addr.address2 ? ', ' + addr.address2 : ''}<br>
            ${addr.city}, ${addr.state} — ${addr.pincode}<br>
            Phone: ${addr.phone}
          </div>
        </div>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-sm btn-outline" onclick="editAddress(${addr.id})" title="Edit address">
            <i class="bi bi-pencil"></i> Edit
          </button>
          <button type="button" class="btn btn-sm btn-outline text-danger" onclick="deleteAddress(${addr.id})" title="Delete address">
            <i class="bi bi-trash"></i> Delete
          </button>
        </div>
      </div>
    </div>`).join('');
}

window.editAddress = (id) => {
  const addr = (window.__meherAddresses || []).find(a => String(a.id) === String(id));
  if (!addr) return;
  const form = document.getElementById('addAddressForm');
  if (!form) return;

  const setVal = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
  setVal('addrId', addr.id);
  setVal('addrName', addr.name);
  setVal('addrPhone', addr.phone);
  setVal('addrLine1', addr.address1);
  setVal('addrLine2', addr.address2 || '');
  setVal('addrLabel', addr.label || 'Home');
  setVal('addrCity', addr.city);
  setVal('addrState', addr.state);
  setVal('addrPincode', addr.pincode);
  const defChk = document.getElementById('addrIsDefault');
  if (defChk) defChk.checked = Boolean(Number(addr.is_default));

  const saveBtn = document.getElementById('saveAddressBtn');
  if (saveBtn) saveBtn.textContent = 'Update Address';

  form.style.display = '';
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
};

window.deleteAddress = async (id) => {
  if (!confirm('Are you sure you want to delete this saved address?')) return;
  if (window.MeherAPI) {
    const res = await MeherAPI.addresses.delete(id);
    MeherToast[res.ok ? 'success' : 'error'](
      res.ok ? 'Address Deleted' : 'Error',
      res.data?.message || (res.ok ? 'Address removed.' : 'Could not delete address.')
    );
    if (res.ok) initAddressPage();
  }
};
