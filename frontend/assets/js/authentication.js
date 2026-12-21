/**
 * MEHER HANDLOOM — Authentication JavaScript
 * Connected to Core PHP backend via MeherAPI.
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initPasswordToggles();
  initLoginForm();
  initRegisterForm();
  initForgotPasswordForm();
  initAuthState();
});

/* ============================================================
   PASSWORD VISIBILITY TOGGLE
   ============================================================ */
function initPasswordToggles() {
  document.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener('click', function () {
      const input = this.closest('.input-with-icon')?.querySelector('input[type]');
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      const icon = this.querySelector('i');
      if (icon) {
        icon.classList.toggle('bi-eye',       !isPassword);
        icon.classList.toggle('bi-eye-slash',  isPassword);
      }
      this.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    });
  });
}

/* ============================================================
   FORM VALIDATION HELPER
   ============================================================ */
const FormValidator = {
  rules: {
    required:  (v) => v.trim() !== '' || 'This field is required.',
    email:     (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'Please enter a valid email address.',
    phone:     (v) => {
      // Strip +91, leading 0, spaces and dashes before testing
      const cleaned = v.replace(/[\s\-\(\)]/g, '').replace(/^\+91/, '').replace(/^0/, '');
      return /^[6-9]\d{9}$/.test(cleaned) || 'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210).';
    },
    minLength: (len) => (v) => v.length >= len || `Must be at least ${len} characters.`,
    maxLength: (len) => (v) => v.length <= len || `Must be no more than ${len} characters.`,
    pin:       (v) => /^\d{6}$/.test(v) || 'PIN code must be 6 digits.',
    password:  (v) => v.length >= 8 || 'Password must be at least 8 characters.',
  },

  validateField(input, ruleFns) {
    const value = input.value;
    for (const fn of ruleFns) {
      const result = fn(value);
      if (result !== true) { this.setError(input, result); return false; }
    }
    this.clearError(input);
    return true;
  },

  setError(input, message) {
    input.classList.add('error');
    input.classList.remove('success');
    const errorEl = input.closest('.form-group')?.querySelector('.form-error');
    if (errorEl) {
      errorEl.style.display = 'flex';
      errorEl.innerHTML = `<i class="bi bi-exclamation-circle"></i> <span>${message}</span>`;
    }
    // Hide the hint text so it doesn't duplicate the error
    const hint = input.closest('.form-group')?.querySelector('.password-hint');
    if (hint) hint.style.display = 'none';
  },

  clearError(input) {
    input.classList.remove('error');
    input.classList.add('success');
    const errorEl = input.closest('.form-group')?.querySelector('.form-error');
    if (errorEl) { errorEl.style.display = 'none'; errorEl.textContent = ''; }
    // Restore hint text
    const hint = input.closest('.form-group')?.querySelector('.password-hint');
    if (hint) hint.style.display = '';
  },
};

/* ============================================================
   LOGIN FORM
   ============================================================ */
function initLoginForm() {
  const form       = document.getElementById('loginForm');
  if (!form) return;
  const emailInput = form.querySelector('[name="email"]');
  const passInput  = form.querySelector('[name="password"]');

  emailInput?.addEventListener('blur', () =>
    FormValidator.validateField(emailInput, [FormValidator.rules.required, FormValidator.rules.email]));
  passInput?.addEventListener('blur', () =>
    FormValidator.validateField(passInput, [FormValidator.rules.required]));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let valid = true;
    if (emailInput) valid = FormValidator.validateField(emailInput, [FormValidator.rules.required, FormValidator.rules.email]) && valid;
    if (passInput)  valid = FormValidator.validateField(passInput,  [FormValidator.rules.required]) && valid;
    if (!valid) return;

    const btn = form.querySelector('[type="submit"]');
    setLoading(btn, true);

    const res = await MeherAPI.auth.login({
      email:    emailInput.value.trim(),
      password: passInput.value,
    });

    setLoading(btn, false);

    if (res.ok && res.data.success) {
      const customer = res.data.data?.customer;
      const userObj = {
        name:     customer?.name  || 'Customer',
        email:    customer?.email || '',
        loggedIn: true,
      };
      localStorage.setItem('meher_user', JSON.stringify(userObj));
      applyAuthUI(userObj);
      MeherToast.success('Welcome back!', `Signed in as ${userObj.name}`);

      // Redirect to query ?redirect=..., stored page, or homepage
      const urlRedirect = new URLSearchParams(window.location.search).get('redirect');
      const returnTo = urlRedirect || sessionStorage.getItem('meher_login_redirect');
      sessionStorage.removeItem('meher_login_redirect');
      setTimeout(() => {
        window.location.href = returnTo || '../index.html';
      }, 700);
    } else {
      MeherToast.error('Login failed', res.data.message || 'Invalid email or password.');
      passInput.value = '';
      FormValidator.setError(passInput, res.data.message || 'Invalid credentials.');
    }
  });
}

/* ============================================================
   REGISTER FORM
   ============================================================ */
function initRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  const fields = {
    name:     form.querySelector('[name="name"]'),
    email:    form.querySelector('[name="email"]'),
    phone:    form.querySelector('[name="phone"]'),
    password: form.querySelector('[name="password"]'),
    confirm:  form.querySelector('[name="confirm_password"]'),
  };

  const ruleMap = {
    name:     [FormValidator.rules.required, FormValidator.rules.minLength(2)],
    email:    [FormValidator.rules.required, FormValidator.rules.email],
    phone:    [FormValidator.rules.required, FormValidator.rules.phone],
    password: [FormValidator.rules.required, FormValidator.rules.password],
    confirm:  [FormValidator.rules.required, (v) => v === fields.password?.value || 'Passwords do not match.'],
  };

  Object.entries(fields).forEach(([key, input]) => {
    input?.addEventListener('blur', () => FormValidator.validateField(input, ruleMap[key]));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let valid = true;
    Object.entries(fields).forEach(([key, input]) => {
      if (input) valid = FormValidator.validateField(input, ruleMap[key]) && valid;
    });
    if (!valid) return;

    const terms = form.querySelector('[name="terms"]');
    const termsError = document.getElementById('termsError');
    if (terms && !terms.checked) {
      if (termsError) termsError.style.display = 'block';
      terms.closest('.form-group')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      MeherToast.error('Please accept terms', 'You must accept the Terms & Conditions to continue.');
      return;
    }
    if (termsError) termsError.style.display = 'none';

    // Clear terms error when user ticks the checkbox
    terms?.addEventListener('change', () => {
      if (termsError) termsError.style.display = 'none';
    }, { once: false });

    const btn = form.querySelector('[type="submit"]');
    setLoading(btn, true);

    const res = await MeherAPI.auth.register({
      name:             fields.name.value.trim(),
      email:            fields.email.value.trim(),
      phone:            fields.phone.value.trim(),
      password:         fields.password.value,
      confirm_password: fields.confirm.value,
    });

    setLoading(btn, false);

    if (res.ok && res.data.success) {
      const customer = res.data.data?.customer;
      const userObj = {
        name:     customer?.name  || fields.name.value.trim(),
        email:    customer?.email || fields.email.value.trim(),
        loggedIn: true,
      };
      localStorage.setItem('meher_user', JSON.stringify(userObj));
      applyAuthUI(userObj);
      MeherToast.success('Account Created!', 'Welcome to Meher Handloom!');
      setTimeout(() => window.location.href = 'my-account.html', 700);
    } else {
      // Map field-level errors back onto inputs
      const errors = res.data.errors || {};
      Object.entries(errors).forEach(([field, msgs]) => {
        const input = fields[field];
        if (input) FormValidator.setError(input, msgs[0]);
      });

      // 409 = duplicate email — highlight the email field explicitly
      if (res.status === 409) {
        if (fields.email) FormValidator.setError(fields.email, res.data.message);
        fields.email?.focus();
      }

      MeherToast.error('Registration failed', res.data.message || 'Please correct the errors above.');
    }
  });
}

/* ============================================================
   FORGOT PASSWORD FORM
   ============================================================ */
function initForgotPasswordForm() {
  const form = document.getElementById('forgotPasswordForm');
  if (!form) return;
  const emailInput = form.querySelector('[name="email"]');

  emailInput?.addEventListener('blur', () =>
    FormValidator.validateField(emailInput, [FormValidator.rules.required, FormValidator.rules.email]));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!FormValidator.validateField(emailInput, [FormValidator.rules.required, FormValidator.rules.email])) return;

    const btn = form.querySelector('[type="submit"]');
    setLoading(btn, true);

    const res = await MeherAPI.auth.forgotPassword({ email: emailInput.value.trim() });
    setLoading(btn, false);

    // Always show success panel (backend uses generic message to prevent email enumeration)
    const formPanel    = document.getElementById('forgotFormPanel');
    const successPanel = document.getElementById('forgotSuccessPanel');
    if (formPanel && successPanel) {
      formPanel.style.display    = 'none';
      successPanel.style.display = '';
      const emailDisplay = successPanel.querySelector('[data-email]');
      if (emailDisplay) emailDisplay.textContent = emailInput.value.trim();
    } else {
      MeherToast.success('Email Sent!', res.data.message || 'Check your inbox for a reset link.');
    }
  });
}

/* ============================================================
   AUTH STATE — sync header UI (login/register buttons vs user menu)
   ============================================================ */
function applyAuthUI(user) {
  const authButtons = document.getElementById('navAuthButtons');
  const userMenu    = document.getElementById('navUserMenu');
  const userInitial = document.getElementById('navUserInitial');
  const userNameEl  = document.getElementById('navUserName');
  const inPages     = window.location.pathname.includes('/pages/');
  const prefix      = inPages ? '' : 'pages/';

  if (user?.loggedIn) {
    // Hide Login/Register buttons, show user menu pill
    if (authButtons) {
      authButtons.hidden = true;
      authButtons.classList.remove('d-lg-flex');
      authButtons.classList.add('d-none');
      authButtons.style.setProperty('display', 'none', 'important');
    }
    if (userMenu) {
      userMenu.hidden = false;
      userMenu.classList.remove('d-none');
      userMenu.style.removeProperty('display');
    }

    const fullName  = user.name || 'Customer';
    const firstName = fullName.split(' ')[0];
    if (userInitial) userInitial.textContent = fullName[0].toUpperCase();
    if (userNameEl)  userNameEl.textContent  = firstName;

    // Update mobile account icon link
    document.querySelectorAll('#headerAccountLink').forEach(el => {
      el.setAttribute('href', `${prefix}my-account.html`);
      el.setAttribute('title', fullName);
    });

    // Update mobile drawer auth section
    const mobileAuthBox = document.querySelector('#mobileNav .mobile-nav-body > div:last-child');
    if (mobileAuthBox) {
      if (!mobileAuthBox.dataset.guestHtml) {
        mobileAuthBox.dataset.guestHtml = mobileAuthBox.innerHTML;
      }
      mobileAuthBox.innerHTML = `
        <div style="font-size:0.85rem;font-weight:600;color:var(--color-text-primary);margin-bottom:0.75rem;">
          <i class="bi bi-person-circle" style="color:var(--color-brand-red);"></i> ${fullName}
        </div>
        <a href="${prefix}my-account.html" class="btn btn-primary w-full mb-2">
          <i class="bi bi-grid"></i> My Account
        </a>
        <a href="${prefix}my-orders.html" class="btn btn-outline w-full mb-2">
          <i class="bi bi-bag"></i> My Orders
        </a>
        <button type="button" id="mobileLogoutBtn" class="btn btn-outline w-full" style="color:var(--color-error);border-color:var(--color-error);">
          <i class="bi bi-box-arrow-right"></i> Logout
        </button>
      `;
      document.getElementById('mobileLogoutBtn')?.addEventListener('click', handleLogoutClick);
    }

    // Populate name/email in account pages
    document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = fullName);
    document.querySelectorAll('[data-user-email]').forEach(el => el.textContent = user.email || '');
    const avatarEl = document.querySelector('.account-avatar');
    if (avatarEl) avatarEl.textContent = fullName[0].toUpperCase();
    const nameEl  = document.getElementById('accountUserName');
    const emailEl = document.getElementById('accountUserEmail');
    if (nameEl)  nameEl.textContent  = fullName;
    if (emailEl) emailEl.textContent = user.email || '';
    const welcomeEl = document.getElementById('welcomeName');
    if (welcomeEl) welcomeEl.textContent = firstName;

  } else {
    // Show Login/Register buttons on desktop, hide user menu
    if (authButtons) {
      authButtons.hidden = false;
      authButtons.classList.remove('d-none');
      authButtons.style.removeProperty('display');
    }
    if (userMenu) {
      userMenu.hidden = true;
      userMenu.classList.remove('d-lg-flex');
      userMenu.classList.add('d-none');
      userMenu.style.setProperty('display', 'none', 'important');
    }

    document.querySelectorAll('#headerAccountLink').forEach(el => {
      el.setAttribute('href', `${prefix}login.html`);
      el.setAttribute('title', 'My Account');
    });

    const mobileAuthBox = document.querySelector('#mobileNav .mobile-nav-body > div:last-child');
    if (mobileAuthBox && mobileAuthBox.dataset.guestHtml) {
      mobileAuthBox.innerHTML = mobileAuthBox.dataset.guestHtml;
    }

    // If this page requires auth (checkout, wishlist, account) store it for post-login redirect
    const authRequired = ['checkout.html', 'wishlist.html', 'my-account.html', 'my-orders.html'];
    const currentPage  = window.location.pathname.split('/').pop();
    if (authRequired.includes(currentPage)) {
      sessionStorage.setItem('meher_login_redirect', window.location.href);
    }
  }
}

async function handleLogoutClick(e) {
  e.preventDefault();
  if (window.MeherAPI) await MeherAPI.auth.logout();
  localStorage.removeItem('meher_user');
  applyAuthUI(null);
  MeherToast.info('Logged Out', 'You have been signed out.');
  const inPages = window.location.pathname.includes('/pages/');
  setTimeout(() => { window.location.href = inPages ? 'login.html' : 'pages/login.html'; }, 700);
}

async function initAuthState() {
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('meher_user') || 'null');
  } catch {
    user = null;
  }

  // Apply immediately from localStorage to prevent flicker
  applyAuthUI(user);

  // Toggle user dropdown on click as well as hover
  const userMenu = document.getElementById('navUserMenu');
  const trigger  = userMenu?.querySelector('.nav-user-trigger');
  if (trigger && userMenu) {
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = userMenu.classList.toggle('open');
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    document.addEventListener('click', (e) => {
      if (!userMenu.contains(e.target)) {
        userMenu.classList.remove('open');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Bind logout buttons (navbar dropdown + account sidebar)
  document.querySelectorAll('#logoutBtn, #navLogoutBtn').forEach(btn => {
    btn.addEventListener('click', handleLogoutClick);
  });

  // Sync with live PHP session when backend is reachable
  if (window.MeherAPI) {
    const res = await MeherAPI.auth.me();
    if (res.ok && res.data?.success && res.data.data?.customer) {
      const c = res.data.data.customer;
      const synced = { name: c.name || 'Customer', email: c.email || '', loggedIn: true };
      localStorage.setItem('meher_user', JSON.stringify(synced));
      applyAuthUI(synced);
    } else if (res.status === 401) {
      localStorage.removeItem('meher_user');
      applyAuthUI(null);
    }
  }
}

/* ============================================================
   CHECKOUT FORM HANDLER
   ============================================================ */
let _checkoutSubmitting = false;

document.getElementById('checkoutForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (_checkoutSubmitting) return;

  const form  = e.target;
  let valid   = true;

  form.querySelectorAll('[data-validate]').forEach(input => {
    const rules = input.dataset.validate.split(',').map(r => {
      const [name, ...args] = r.trim().split(':');
      const ruleFn = FormValidator.rules[name];
      return args.length ? ruleFn(args[0]) : ruleFn;
    }).filter(Boolean);
    if (!FormValidator.validateField(input, rules)) valid = false;
  });

  if (!valid) {
    MeherToast.error('Please complete all required fields', '');
    form.querySelector('.form-control.error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const cart = MeherCart.items;
  if (!cart.length) {
    MeherToast.warning('Your bag is empty', 'Please add items before placing an order.');
    return;
  }

  const btn = form.querySelector('[type="submit"]') || document.querySelector(`[form="${form.id}"][type="submit"]`);
  _checkoutSubmitting = true;
  setLoading(btn, true);

  // Build order payload from form + cart
  const coupon = sessionStorage.getItem('meher_coupon') || '';

  const payload = {
    customer_name:  form.querySelector('[name="name"]')?.value.trim(),
    customer_email: form.querySelector('[name="email"]')?.value.trim(),
    customer_phone: form.querySelector('[name="phone"]')?.value.trim(),
    shipping_addr1: form.querySelector('[name="address1"]')?.value.trim(),
    shipping_addr2: form.querySelector('[name="address2"]')?.value.trim() || '',
    shipping_city:  form.querySelector('[name="city"]')?.value.trim(),
    shipping_state: form.querySelector('[name="state"]')?.value.trim(),
    shipping_pin:   form.querySelector('[name="pincode"]')?.value.trim(),
    payment_method: form.querySelector('[name="payment"]:checked')?.value || 'cod',
    coupon_code:    coupon,
    items: cart.map(i => ({ product_id: i.id, qty: i.qty })),
  };

  let res;
  try {
    res = await MeherAPI.orders.place(payload);
  } finally {
    _checkoutSubmitting = false;
    setLoading(btn, false);
  }

  const orderNumber = res?.data?.data?.order?.order_number;

  if (res?.ok && res.data?.success && orderNumber) {
    // If Razorpay payment, open checkout popup
    if (payload.payment_method === 'razorpay') {
      await handleRazorpayPayment(orderNumber, payload);
      return;
    }

    // COD / UPI / Card / NetBanking — show confirmation
    document.getElementById('orderConfirmNumber') &&
      (document.getElementById('orderConfirmNumber').textContent = orderNumber);

    const confirmPanel  = document.getElementById('orderConfirmPanel');
    const checkoutPanel = document.getElementById('checkoutFormPanel');

    if (confirmPanel && checkoutPanel) {
      checkoutPanel.style.display = 'none';
      confirmPanel.style.display  = '';
      confirmPanel.classList.add('page-enter');
    }

    MeherCart.clear();
    if (typeof MeherAPI !== 'undefined' && MeherAPI.cart?.clear) {
      try { await MeherAPI.cart.clear(); } catch {}
    }

    // If customer used a new address and opted to save it for future orders
    const saveNewChk = document.getElementById('saveNewAddressCheck');
    const setDefChk  = document.getElementById('setNewAddressDefaultCheck');
    if (typeof MeherAPI !== 'undefined' && !window.__checkoutSelectedAddressId && saveNewChk?.checked) {
      const user = JSON.parse(localStorage.getItem('meher_user') || 'null');
      if (user?.loggedIn) {
        try {
          await MeherAPI.addresses.create({
            label:      'Home',
            name:       payload.customer_name,
            phone:      payload.customer_phone,
            address1:   payload.shipping_addr1,
            address2:   payload.shipping_addr2 || '',
            city:       payload.shipping_city,
            state:      payload.shipping_state,
            pincode:    payload.shipping_pin,
            is_default: setDefChk?.checked ? 1 : 0,
          });
        } catch {}
      }
    }

    sessionStorage.removeItem('meher_coupon');
  } else {
    const errors = res?.data?.errors;
    if (Array.isArray(errors)) {
      MeherToast.error('Order failed', errors.join('. '));
    } else if (errors && typeof errors === 'object') {
      const firstErr = Object.values(errors).flat()[0];
      MeherToast.error('Order failed', firstErr || res?.data?.message || 'Please check your details.');
    } else {
      MeherToast.error('Order failed', res?.data?.message || 'Unable to place order. Please try again.');
    }
  }
});

async function handleRazorpayPayment(orderNumber, payload) {
  const createRes = await MeherAPI.payments.create({ order_number: orderNumber });
  if (!createRes.ok) {
    MeherToast.error('Payment Error', createRes.data.message || 'Could not initiate payment.');
    return;
  }

  const pd = createRes.data.data;

  const options = {
    key:         pd.razorpay_key_id,
    amount:      pd.amount_paisa,
    currency:    pd.currency,
    name:        'Meher Handloom',
    description: `Order ${orderNumber}`,
    order_id:    pd.razorpay_order_id,
    prefill: {
      name:    pd.customer_name,
      email:   pd.customer_email,
      contact: pd.customer_phone,
    },
    theme: { color: '#B01C2E' },
    handler: async (response) => {
      const verifyRes = await MeherAPI.payments.verify({
        razorpay_order_id:   response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature:  response.razorpay_signature,
        order_number:        orderNumber,
      });

      if (verifyRes.ok && verifyRes.data.success) {
        document.getElementById('orderConfirmNumber') &&
          (document.getElementById('orderConfirmNumber').textContent = orderNumber);
        document.getElementById('checkoutFormPanel').style.display = 'none';
        document.getElementById('orderConfirmPanel').style.display = '';
        MeherCart.clear();
        sessionStorage.removeItem('meher_coupon');
      } else {
        MeherToast.error('Payment Verification Failed', verifyRes.data.message);
      }
    },
    modal: {
      ondismiss: () => MeherToast.warning('Payment Cancelled', 'Your order is saved. Complete payment when ready.'),
    },
  };

  if (window.Razorpay) {
    new window.Razorpay(options).open();
  } else {
    MeherToast.error('Razorpay not loaded', 'Please reload the page.');
  }
}

/* ============================================================
   HELPERS
   ============================================================ */
function setLoading(btn, loading) {
  if (!btn) return;
  if (loading) {
    btn._originalText = btn.innerHTML;
    btn.innerHTML = `<span style="display:inline-block;width:16px;height:16px;border:2px solid rgba(255,255,255,0.3);border-top-color:white;border-radius:50%;animation:spin 0.8s linear infinite;"></span> Please wait…`;
    btn.disabled = true;
  } else {
    btn.innerHTML = btn._originalText || btn.innerHTML;
    btn.disabled  = false;
  }
}
