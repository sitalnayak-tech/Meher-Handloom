/**
 * MEHER HANDLOOM — Central API Client
 * All backend communication goes through this module.
 * Uses Fetch API with consistent error handling.
 */

'use strict';

const MeherAPI = {
  // Auto-detect backend URL based on current page location (works on XAMPP subfolder & root deployments)
  get BASE_URL() {
    const proto = window.location.protocol;
    const host  = window.location.hostname;
    const port  = window.location.port ? ':' + window.location.port : '';
    const path  = window.location.pathname;
    const idx   = path.indexOf('/frontend/');
    const base  = idx !== -1 ? path.slice(0, idx) : '';
    return `${proto}//${host}${port}${base}/backend`;
  },

  _csrfToken: null,

  // ── Core Fetch ────────────────────────────────────────────────

  async request(method, endpoint, data = null, isFormData = false) {
    const url = `${this.BASE_URL}${endpoint}`;

    const headers = {};
    if (!isFormData) {
      headers['Content-Type'] = 'application/json';
    }

    if (this._csrfToken) {
      headers['X-CSRF-Token'] = this._csrfToken;
    }

    const options = {
      method: method.toUpperCase(),
      headers,
      credentials: 'include', // send session cookie
    };

    if (data !== null && !['GET', 'HEAD'].includes(method.toUpperCase())) {
      options.body = isFormData ? data : JSON.stringify(data);
    }

    try {
      const response = await fetch(url, options);
      const json     = await response.json();

      if (json?.data?.csrf_token) {
        this._csrfToken = json.data.csrf_token;
      }

      if (!response.ok && !json) {
        throw new Error(`HTTP ${response.status}`);
      }

      return { ok: response.ok, status: response.status, data: json };
    } catch (err) {
      console.error(`[MeherAPI] ${method} ${endpoint} failed:`, err);
      return {
        ok: false,
        status: 0,
        data: { success: false, message: 'Network error. Please check your connection.' },
      };
    }
  },

  get(endpoint)              { return this.request('GET',    endpoint); },
  post(endpoint, body)       { return this.request('POST',   endpoint, body); },
  put(endpoint, body)        { return this.request('PUT',    endpoint, body); },
  del(endpoint)              { return this.request('DELETE', endpoint); },
  upload(endpoint, formData) { return this.request('POST',   endpoint, formData, true); },

  // ── CSRF ──────────────────────────────────────────────────────

  async fetchCsrfToken() {
    const res = await this.get('/api/csrf');
    if (res.ok && res.data?.data?.csrf_token) {
      this._csrfToken = res.data.data.csrf_token;
    }
    return this._csrfToken;
  },

  // ── Auth ──────────────────────────────────────────────────────

  auth: {
    register: (body) => MeherAPI.post('/api/auth/register', body),
    login:    (body) => MeherAPI.post('/api/auth/login',    body),
    logout:   async () => {
      if (!MeherAPI._csrfToken) {
        await MeherAPI.fetchCsrfToken();
      }
      const res = await MeherAPI.post('/api/auth/logout', {});
      MeherAPI._csrfToken = null;
      return res;
    },
    me:       ()     => MeherAPI.get('/api/auth/me'),
    updateProfile:    (body) => MeherAPI.request('PUT', '/api/auth/profile', body),
    forgotPassword:   (body) => MeherAPI.post('/api/auth/forgot-password', body),
    resetPassword:    (body) => MeherAPI.post('/api/auth/reset-password',  body),
  },

  // ── Categories ────────────────────────────────────────────────

  categories: {
    list:  ()     => MeherAPI.get('/api/categories'),
    show:  (slug) => MeherAPI.get(`/api/categories/${slug}`),
  },

  // ── Products ──────────────────────────────────────────────────

  products: {
    list: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return MeherAPI.get(`/api/products${qs ? '?' + qs : ''}`);
    },
    show:        (slug) => MeherAPI.get(`/api/products/${slug}`),
    featured:    ()     => MeherAPI.get('/api/products/featured'),
    newArrivals: ()     => MeherAPI.get('/api/products/new-arrivals'),
    bestSellers: ()     => MeherAPI.get('/api/products/best-sellers'),
    reviews:     (slug) => MeherAPI.get(`/api/products/${slug}/reviews`),
    addReview:   (slug, body) => MeherAPI.post(`/api/products/${slug}/reviews`, body),
  },

  // ── Cart ──────────────────────────────────────────────────────

  cart: {
    get:        ()             => MeherAPI.get('/api/cart'),
    add:        (body)         => MeherAPI.post('/api/cart/items', body),
    update:     (id, body)     => MeherAPI.request('PUT', `/api/cart/items/${id}`, body),
    remove:     (id)           => MeherAPI.del(`/api/cart/items/${id}`),
    clear:      ()             => MeherAPI.del('/api/cart'),
  },

  // ── Wishlist ──────────────────────────────────────────────────

  wishlist: {
    get:    ()        => MeherAPI.get('/api/wishlist'),
    toggle: (body)    => MeherAPI.post('/api/wishlist', body),
    remove: (productId) => MeherAPI.del(`/api/wishlist/${productId}`),
  },

  // ── Orders ────────────────────────────────────────────────────

  orders: {
    validateCheckout: (body)   => MeherAPI.post('/api/checkout/validate', body),
    place:            (body)   => MeherAPI.post('/api/orders', body),
    list:             ()       => MeherAPI.get('/api/orders'),
    show:             (number) => MeherAPI.get(`/api/orders/${number}`),
    tracking:         (number) => MeherAPI.get(`/api/orders/${number}/tracking`),
  },

  // ── Payments ──────────────────────────────────────────────────

  payments: {
    create: (body) => MeherAPI.post('/api/payments/create', body),
    verify: (body) => MeherAPI.post('/api/payments/verify', body),
  },

  // ── Coupon ────────────────────────────────────────────────────

  coupons: {
    validate: (body) => MeherAPI.post('/api/coupons/validate', body),
  },

  // ── Pincode ───────────────────────────────────────────────────

  pincode: {
    check: (pincode) => MeherAPI.post('/api/pincode/check', { pincode }),
  },

  // ── Addresses ─────────────────────────────────────────────────

  addresses: {
    list:   ()        => MeherAPI.get('/api/addresses'),
    create: (body)    => MeherAPI.post('/api/addresses', body),
    update: (id,body) => MeherAPI.request('PUT', `/api/addresses/${id}`, body),
    delete: (id)      => MeherAPI.del(`/api/addresses/${id}`),
  },

  // ── Suggestions ───────────────────────────────────────────────

  suggestions: {
    submit: (formData) => MeherAPI.upload('/api/suggestions', formData),
  },

  // ── Newsletter ────────────────────────────────────────────────

  newsletter: {
    subscribe: (body) => MeherAPI.post('/api/newsletter', body),
  },

  // ── Contact ───────────────────────────────────────────────────

  contact: {
    send: (body) => MeherAPI.post('/api/contact', body),
  },

  // ── Membership ────────────────────────────────────────────────

  membership: {
    plans:          ()     => MeherAPI.get('/api/membership/plans'),
    me:             ()     => MeherAPI.get('/api/membership/me'),
    join:           (body = {}) => MeherAPI.post('/api/membership/join', body),
    updateBirthday: (body) => MeherAPI.request('PUT', '/api/membership/birthday', body),
  },

  // ── Init ──────────────────────────────────────────────────────

  async init() {
    // Fetch CSRF token silently — ignore failure (graceful degradation)
    try {
      await this.fetchCsrfToken();
    } catch {}
  },
};

window.MeherAPI = MeherAPI;

// Auto-init on load
document.addEventListener('DOMContentLoaded', () => {
  MeherAPI.init();
});
