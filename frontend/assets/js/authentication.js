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

    // If this page requires auth (checkout, wishlist, account, cart, orders) store it for post-login redirect
    const authRequired = ['checkout.html', 'wishlist.html', 'my-account.html', 'my-orders.html', 'order-tracking.html', 'cart.html'];
    const currentPage  = window.location.pathname.split('/').pop();
    if (authRequired.includes(currentPage)) {
      sessionStorage.setItem('meher_login_redirect', window.location.href);
    }
  }
}

/* ============================================================
   GLOBAL CUSTOMER AUTH STATE & LOGIN MODAL
   ============================================================ */
const AUTH_PROTECTED_PAGES = [
  'checkout.html',
  'wishlist.html',
  'my-account.html',
  'my-orders.html',
  'order-tracking.html',
  'cart.html',
];

window.MeherAuth = {
  _customer: null,
  _verified: false,
  _verifyPromise: null,

  isLoggedIn() {
    return this._verified && Boolean(this._customer);
  },

  async ensureVerified() {
    if (this._verified) return Boolean(this._customer);
    if (this._verifyPromise) return this._verifyPromise;
    if (!window.MeherAPI) {
      this._verified = true;
      this._customer = null;
      return false;
    }
    this._verifyPromise = (async () => {
      try {
        const res = await MeherAPI.auth.me();
        if (res.ok && res.data?.success && res.data.data?.customer) {
          this.setCustomer(res.data.data.customer);
          return true;
        }
        this.clearClientState();
        return false;
      } catch {
        this._verified = true;
        this._customer = null;
        return false;
      } finally {
        this._verifyPromise = null;
      }
    })();
    return this._verifyPromise;
  },

  async requireAuth({ type, product, message } = {}) {
    const ok = await this.ensureVerified();
    if (ok) return true;
    if (window.MeherAuthModal) {
      window.MeherAuthModal.open({ type, product, message });
    } else {
      const inPages = window.location.pathname.includes('/pages/');
      window.location.href = inPages ? 'login.html' : 'pages/login.html';
    }
    return false;
  },

  setCustomer(customer) {
    this._customer = customer || null;
    this._verified = true;
    if (customer) {
      const userObj = {
        name:     customer.name || 'Customer',
        email:    customer.email || '',
        loggedIn: true,
      };
      localStorage.setItem('meher_user', JSON.stringify(userObj));
      applyAuthUI(userObj);
    } else {
      this.clearClientState();
    }
  },

  clearClientState() {
    this._customer = null;
    this._verified = true;
    localStorage.removeItem('meher_user');
    localStorage.removeItem('meher_cart');
    localStorage.removeItem('meher_wishlist');
    applyAuthUI(null);
    if (window.MeherCart) window.MeherCart.syncUI();
    if (window.MeherWishlist) window.MeherWishlist.syncUI();
  },
};

window.MeherAuthModal = {
  _pendingAction: null,
  _modalEl: null,

  _inPages() {
    return window.location.pathname.includes('/pages/');
  },

  _ensureModal() {
    if (this._modalEl) return this._modalEl;

    if (!document.getElementById('meher-auth-modal-styles')) {
      const style = document.createElement('style');
      style.id = 'meher-auth-modal-styles';
      style.textContent = `
        .mh-auth-backdrop {
          position: fixed; inset: 0; z-index: 1050;
          background: rgba(28, 21, 18, 0.58);
          backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center;
          padding: 1rem; opacity: 0; pointer-events: none;
          transition: opacity 0.25s ease;
        }
        .mh-auth-backdrop.open { opacity: 1; pointer-events: auto; }
        .mh-auth-dialog {
          width: 100%; max-width: 440px; max-height: 92vh; overflow-y: auto;
          background: #FDFAF5; color: #2A1F1A;
          border: 1px solid rgba(201, 169, 110, 0.35);
          border-radius: 16px;
          box-shadow: 0 24px 60px rgba(24, 15, 10, 0.28);
          padding: 1.75rem; position: relative;
          transform: translateY(14px) scale(0.98);
          transition: transform 0.28s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .mh-auth-backdrop.open .mh-auth-dialog { transform: translateY(0) scale(1); }
        .mh-auth-close {
          position: absolute; top: 1rem; right: 1rem;
          width: 34px; height: 34px; border-radius: 50%;
          border: 1px solid rgba(42, 31, 26, 0.14);
          background: #fff; color: #2A1F1A;
          display: inline-flex; align-items: center; justify-content: center;
          cursor: pointer; transition: background 0.15s ease;
        }
        .mh-auth-close:hover { background: #F5EFE4; }
        .mh-auth-title {
          font-family: 'Playfair Display', Georgia, serif;
          font-size: 1.45rem; font-weight: 700; margin: 0 0 0.35rem;
          color: #2A1F1A; padding-right: 2rem;
        }
        .mh-auth-subtitle {
          font-size: 0.9rem; color: #6F5F54; margin: 0 0 1.15rem; line-height: 1.45;
        }
        .mh-auth-tabs {
          display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem;
          background: #EFE7D8; padding: 0.28rem; border-radius: 10px;
          margin-bottom: 1.2rem;
        }
        .mh-auth-tab {
          border: 0; background: transparent; padding: 0.55rem 0.75rem;
          border-radius: 8px; font-weight: 600; font-size: 0.88rem;
          color: #6F5F54; cursor: pointer; transition: all 0.18s ease;
        }
        .mh-auth-tab.active {
          background: #fff; color: #7C1D26;
          box-shadow: 0 2px 8px rgba(42, 31, 26, 0.08);
        }
        .mh-auth-submit {
          width: 100%; border: 0; border-radius: 8px;
          padding: 0.72rem 1rem; font-weight: 600; font-size: 0.92rem;
          background: #7C1D26; color: #fff; cursor: pointer;
          transition: background 0.18s ease;
        }
        .mh-auth-submit:hover:not(:disabled) { background: #64151D; }
        .mh-auth-submit:disabled { opacity: 0.7; cursor: wait; }
        .mh-auth-error {
          display: none; font-size: 0.83rem; color: #991B1B;
          background: #FEF2F2; border: 1px solid #FECACA;
          border-radius: 8px; padding: 0.55rem 0.75rem; margin-bottom: 0.9rem;
        }
      `;
      document.head.appendChild(style);
    }

    const forgotHref = this._inPages() ? 'forgot-password.html' : 'pages/forgot-password.html';
    const wrapper = document.createElement('div');
    wrapper.id = 'meherAuthModal';
    wrapper.className = 'mh-auth-backdrop';
    wrapper.setAttribute('role', 'dialog');
    wrapper.setAttribute('aria-modal', 'true');
    wrapper.setAttribute('aria-labelledby', 'mhAuthModalTitle');
    wrapper.innerHTML = `
      <div class="mh-auth-dialog">
        <button type="button" class="mh-auth-close" id="mhAuthModalClose" aria-label="Close login modal">
          <i class="bi bi-x-lg"></i>
        </button>
        <h2 class="mh-auth-title" id="mhAuthModalTitle">Sign in to Meher Handloom</h2>
        <p class="mh-auth-subtitle" id="mhAuthModalSubtitle">Please login to continue.</p>

        <div class="mh-auth-tabs" role="tablist">
          <button type="button" class="mh-auth-tab active" data-mh-tab="login" role="tab" aria-selected="true">Sign In</button>
          <button type="button" class="mh-auth-tab" data-mh-tab="register" role="tab" aria-selected="false">Create Account</button>
        </div>

        <div class="mh-auth-error" id="mhAuthModalError" role="alert"></div>

        <form id="mhModalLoginForm" novalidate>
          <div class="form-group mb-3">
            <label class="form-label" for="mhModalLoginEmail">Email Address</label>
            <div class="input-with-icon">
              <i class="bi bi-envelope input-icon"></i>
              <input type="email" id="mhModalLoginEmail" name="email" class="form-control" placeholder="you@example.com" required autocomplete="email">
            </div>
            <div class="form-error"></div>
          </div>
          <div class="form-group mb-2">
            <label class="form-label" for="mhModalLoginPass">Password</label>
            <div class="input-with-icon">
              <i class="bi bi-lock input-icon"></i>
              <input type="password" id="mhModalLoginPass" name="password" class="form-control" placeholder="Enter your password" required autocomplete="current-password">
              <button type="button" class="password-toggle" aria-label="Show password"><i class="bi bi-eye"></i></button>
            </div>
            <div class="form-error"></div>
          </div>
          <div class="d-flex justify-content-end mb-3">
            <a href="${forgotHref}" style="font-size:0.82rem;color:#7C1D26;text-decoration:none;">Forgot password?</a>
          </div>
          <button type="submit" class="mh-auth-submit">Sign In &amp; Continue</button>
        </form>

        <form id="mhModalRegisterForm" style="display:none;" novalidate>
          <div class="form-group mb-2">
            <label class="form-label" for="mhModalRegName">Full Name</label>
            <div class="input-with-icon">
              <i class="bi bi-person input-icon"></i>
              <input type="text" id="mhModalRegName" name="name" class="form-control" placeholder="Your full name" required autocomplete="name">
            </div>
            <div class="form-error"></div>
          </div>
          <div class="form-group mb-2">
            <label class="form-label" for="mhModalRegEmail">Email Address</label>
            <div class="input-with-icon">
              <i class="bi bi-envelope input-icon"></i>
              <input type="email" id="mhModalRegEmail" name="email" class="form-control" placeholder="you@example.com" required autocomplete="email">
            </div>
            <div class="form-error"></div>
          </div>
          <div class="form-group mb-2">
            <label class="form-label" for="mhModalRegPhone">Phone Number</label>
            <div class="input-with-icon">
              <i class="bi bi-phone input-icon"></i>
              <input type="tel" id="mhModalRegPhone" name="phone" class="form-control" placeholder="10-digit mobile number" required autocomplete="tel">
            </div>
            <div class="form-error"></div>
          </div>
          <div class="form-group mb-2">
            <label class="form-label" for="mhModalRegPass">Password</label>
            <div class="input-with-icon">
              <i class="bi bi-lock input-icon"></i>
              <input type="password" id="mhModalRegPass" name="password" class="form-control" placeholder="Minimum 8 characters" required autocomplete="new-password">
              <button type="button" class="password-toggle" aria-label="Show password"><i class="bi bi-eye"></i></button>
            </div>
            <div class="form-error"></div>
          </div>
          <div class="form-group mb-3">
            <label class="form-label" for="mhModalRegConfirm">Confirm Password</label>
            <div class="input-with-icon">
              <i class="bi bi-lock-fill input-icon"></i>
              <input type="password" id="mhModalRegConfirm" name="confirm_password" class="form-control" placeholder="Re-enter password" required autocomplete="new-password">
              <button type="button" class="password-toggle" aria-label="Show password"><i class="bi bi-eye"></i></button>
            </div>
            <div class="form-error"></div>
          </div>
          <button type="submit" class="mh-auth-submit">Create Account &amp; Continue</button>
        </form>
      </div>
    `;
    document.body.appendChild(wrapper);
    this._modalEl = wrapper;

    wrapper.querySelectorAll('.password-toggle').forEach(btn => {
      btn.addEventListener('click', function () {
        const input = this.closest('.input-with-icon')?.querySelector('input[type]');
        if (!input) return;
        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';
        const icon = this.querySelector('i');
        if (icon) {
          icon.classList.toggle('bi-eye', !isPassword);
          icon.classList.toggle('bi-eye-slash', isPassword);
        }
        this.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
      });
    });

    const loginForm = wrapper.querySelector('#mhModalLoginForm');
    const regForm   = wrapper.querySelector('#mhModalRegisterForm');
    const errBox    = wrapper.querySelector('#mhAuthModalError');

    wrapper.querySelectorAll('[data-mh-tab]').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.mhTab;
        errBox.style.display = 'none';
        wrapper.querySelectorAll('[data-mh-tab]').forEach(t => {
          const active = t.dataset.mhTab === target;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        loginForm.style.display = target === 'login' ? '' : 'none';
        regForm.style.display   = target === 'register' ? '' : 'none';
      });
    });

    wrapper.querySelector('#mhAuthModalClose').addEventListener('click', () => this.close());
    wrapper.addEventListener('click', (e) => {
      if (e.target === wrapper) this.close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && wrapper.classList.contains('open')) this.close();
    });

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.style.display = 'none';
      const emailInput = loginForm.querySelector('[name="email"]');
      const passInput  = loginForm.querySelector('[name="password"]');
      const ok = FormValidator.validateField(emailInput, [FormValidator.rules.required, FormValidator.rules.email])
        && FormValidator.validateField(passInput, [FormValidator.rules.required]);
      if (!ok) return;

      const btn = loginForm.querySelector('[type="submit"]');
      btn.disabled = true;
      const origText = btn.textContent;
      btn.textContent = 'Signing in...';

      const res = await MeherAPI.auth.login({
        email:    emailInput.value.trim(),
        password: passInput.value,
      });

      btn.disabled = false;
      btn.textContent = origText;

      if (res.ok && res.data?.success) {
        await this._onAuthSuccess(res.data.data?.customer);
      } else {
        errBox.textContent = res.data?.message || 'Invalid email or password.';
        errBox.style.display = 'block';
      }
    });

    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      errBox.style.display = 'none';
      const f = {
        name:     regForm.querySelector('[name="name"]'),
        email:    regForm.querySelector('[name="email"]'),
        phone:    regForm.querySelector('[name="phone"]'),
        password: regForm.querySelector('[name="password"]'),
        confirm:  regForm.querySelector('[name="confirm_password"]'),
      };
      let valid = true;
      valid = FormValidator.validateField(f.name, [FormValidator.rules.required, FormValidator.rules.minLength(2)]) && valid;
      valid = FormValidator.validateField(f.email, [FormValidator.rules.required, FormValidator.rules.email]) && valid;
      valid = FormValidator.validateField(f.phone, [FormValidator.rules.required, FormValidator.rules.phone]) && valid;
      valid = FormValidator.validateField(f.password, [FormValidator.rules.required, FormValidator.rules.password]) && valid;
      valid = FormValidator.validateField(f.confirm, [FormValidator.rules.required, (v) => v === f.password.value || 'Passwords do not match.']) && valid;
      if (!valid) return;

      const btn = regForm.querySelector('[type="submit"]');
      btn.disabled = true;
      const origText = btn.textContent;
      btn.textContent = 'Creating account...';

      const res = await MeherAPI.auth.register({
        name:             f.name.value.trim(),
        email:            f.email.value.trim(),
        phone:            f.phone.value.trim(),
        password:         f.password.value,
        confirm_password: f.confirm.value,
      });

      btn.disabled = false;
      btn.textContent = origText;

      if (res.ok && res.data?.success) {
        await this._onAuthSuccess(res.data.data?.customer);
      } else {
        errBox.textContent = res.data?.message || 'Registration failed. Please check your details.';
        errBox.style.display = 'block';
      }
    });

    return wrapper;
  },

  open({ type, product, message } = {}) {
    this._pendingAction = type ? { type, product } : null;
    const modal = this._ensureModal();
    const sub = modal.querySelector('#mhAuthModalSubtitle');
    const err = modal.querySelector('#mhAuthModalError');
    if (sub && message) sub.textContent = message;
    if (err) err.style.display = 'none';
    modal.classList.add('open');
    setTimeout(() => modal.querySelector('#mhModalLoginEmail')?.focus(), 80);
  },

  close() {
    if (this._modalEl) this._modalEl.classList.remove('open');
  },

  async _onAuthSuccess(customer) {
    const action = this._pendingAction;
    this._pendingAction = null;
    window.MeherAuth.setCustomer(customer || { name: 'Customer', email: '' });
    this.close();
    MeherToast.success('Welcome!', `Signed in as ${customer?.name || 'Customer'}`);

    if (window.MeherCart) await window.MeherCart.syncFromServer();
    if (window.MeherWishlist) await window.MeherWishlist.syncFromServer();

    if (!action || !action.product) return;
    if (action.type === 'wishlist' && window.MeherWishlist) {
      await window.MeherWishlist.add(action.product);
    } else if (action.type === 'cart' && window.MeherCart) {
      if (await window.MeherCart.add(action.product)) {
        window.MeherCart.openDrawer();
      }
    } else if (action.type === 'buyNow' && window.MeherCart) {
      await window.MeherCart.buyNow(action.product);
    }
  },
};

async function handleLogoutClick(e) {
  e.preventDefault();
  if (window.MeherAPI) await MeherAPI.auth.logout();
  window.MeherAuth.clearClientState();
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

  // Sync with live PHP session (and restore via MH_CUSTOMER_REMEMBER if PHP session expired)
  if (window.MeherAPI) {
    const loggedIn = await window.MeherAuth.ensureVerified();
    if (loggedIn) {
      if (window.MeherCart) await window.MeherCart.syncFromServer();
      if (window.MeherWishlist) await window.MeherWishlist.syncFromServer();
    } else {
      const currentPage = window.location.pathname.split('/').pop();
      if (AUTH_PROTECTED_PAGES.includes(currentPage)) {
        sessionStorage.setItem('meher_login_redirect', window.location.href);
        const inPages = window.location.pathname.includes('/pages/');
        window.location.replace(inPages ? 'login.html' : 'pages/login.html');
      }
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
