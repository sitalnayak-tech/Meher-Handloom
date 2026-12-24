/**
 * MEHER HANDLOOM — Dedicated Admin API Client & UI Utilities
 */

'use strict';

const MeherAdminAPI = {
  get BASE_URL() {
    const proto = window.location.protocol;
    const host  = window.location.hostname;
    const port  = window.location.port ? ':' + window.location.port : '';
    const path  = window.location.pathname;
    const idx   = path.indexOf('/admin/');
    const base  = idx !== -1 ? path.slice(0, idx) : (path.endsWith('/admin') ? path.slice(0, -6) : '');
    return `${proto}//${host}${port}${base}/backend`;
  },

  _csrfToken: null,

  async request(method, endpoint, body = null, isFormData = false) {
    const options = {
      method,
      credentials: 'include',
      headers: {},
    };

    if (this._csrfToken && method !== 'GET' && method !== 'HEAD') {
      options.headers['X-CSRF-Token'] = this._csrfToken;
    }

    if (body !== null && method !== 'GET' && method !== 'HEAD') {
      if (isFormData) {
        options.body = body;
      } else {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
    }

    try {
      const response = await fetch(`${this.BASE_URL}${endpoint}`, options);
      const json = await response.json().catch(() => ({}));
      if (json?.data?.csrf_token) {
        this._csrfToken = json.data.csrf_token;
      }
      return { ok: response.ok, status: response.status, data: json };
    } catch (err) {
      console.error(`[MeherAdminAPI] ${method} ${endpoint}`, err);
      return {
        ok: false,
        status: 0,
        data: { success: false, message: 'Network error connecting to backend.' },
      };
    }
  },

  get(endpoint)              { return this.request('GET', endpoint); },
  post(endpoint, body)       { return this.request('POST', endpoint, body); },
  put(endpoint, body)        { return this.request('PUT', endpoint, body); },
  del(endpoint)              { return this.request('DELETE', endpoint); },
  upload(endpoint, formData) { return this.request('POST', endpoint, formData, true); },

  auth: {
    login:         (body) => MeherAdminAPI.post('/api/admin/auth/login', body),
    logout:        async () => {
      if (!MeherAdminAPI._csrfToken) {
        await MeherAdminAPI.auth.me();
      }
      const res = await MeherAdminAPI.post('/api/admin/auth/logout', {});
      MeherAdminAPI._csrfToken = null;
      return res;
    },
    me:            ()     => MeherAdminAPI.get('/api/admin/auth/me'),
    updateProfile: (body) => MeherAdminAPI.put('/api/admin/auth/profile', body),
  },

  dashboard: {
    overview: (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return MeherAdminAPI.get(`/api/admin/dashboard${qs ? '?' + qs : ''}`);
    },
  },

  products: {
    list:       (qs = '') => MeherAdminAPI.get(`/api/admin/products${qs ? '?' + qs : ''}`),
    categories: ()        => MeherAdminAPI.get('/api/admin/categories'),
    create:     (body)    => MeherAdminAPI.post('/api/admin/products', body),
    update:     (id, b)   => MeherAdminAPI.put(`/api/admin/products/${id}`, b),
    remove:     (id)      => MeherAdminAPI.del(`/api/admin/products/${id}`),
    uploadImg:  (fd)      => MeherAdminAPI.upload('/api/admin/products/upload-image', fd),
  },

  orders: {
    list:   (qs = '') => MeherAdminAPI.get(`/api/admin/orders${qs ? '?' + qs : ''}`),
    show:   (id)      => MeherAdminAPI.get(`/api/admin/orders/${id}`),
    update: (id, b)   => MeherAdminAPI.put(`/api/admin/orders/${id}`, b),
  },

  customers: {
    list:         (search = '') => MeherAdminAPI.get(`/api/admin/customers${search ? '?search=' + encodeURIComponent(search) : ''}`),
    show:         (id)          => MeherAdminAPI.get(`/api/admin/customers/${id}`),
    update:       (id, b)       => MeherAdminAPI.put(`/api/admin/customers/${id}`, b),
    toggleStatus: (id, active)  => MeherAdminAPI.put(`/api/admin/customers/${id}/status`, { is_active: active }),
  },

  memberships: {
    list:          (qs = '')      => MeherAdminAPI.get(`/api/admin/memberships${qs ? '?' + qs : ''}`),
    toggleStatus:  (id, status)   => MeherAdminAPI.put(`/api/admin/memberships/${id}/status`, { status }),
    benefits:      ()             => MeherAdminAPI.get('/api/admin/membership-benefits'),
    createBenefit: (body)         => MeherAdminAPI.post('/api/admin/membership-benefits', body),
    updateBenefit: (id, body)     => MeherAdminAPI.put(`/api/admin/membership-benefits/${id}`, body),
    deleteBenefit: (id)           => MeherAdminAPI.del(`/api/admin/membership-benefits/${id}`),
  },

  suggestions: {
    list:         (qs = '')    => MeherAdminAPI.get(`/api/admin/suggestions${qs ? '?' + qs : ''}`),
    updateStatus: (id, status) => MeherAdminAPI.put(`/api/admin/suggestions/${id}/status`, { status }),
  },

  banners: {
    list:      ()      => MeherAdminAPI.get('/api/admin/banners'),
    create:    (body)  => MeherAdminAPI.post('/api/admin/banners', body),
    update:    (id, b) => MeherAdminAPI.put(`/api/admin/banners/${id}`, b),
    remove:    (id)    => MeherAdminAPI.del(`/api/admin/banners/${id}`),
    uploadImg: (fd)    => MeherAdminAPI.upload('/api/admin/banners/upload-image', fd),
  },
};

const AdminUI = {
  esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  },

  money(val) {
    const n = parseFloat(val || 0);
    return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  },

  date(dt) {
    if (!dt) return '—';
    const d = new Date(dt);
    if (isNaN(d.getTime())) return String(dt);
    return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
  },

  frontendImg(path) {
    if (!path) return '../frontend/assets/images/products/pasapali-sambalpuri.jpg';
    const clean = String(path).trim();
    if (/^(https?:)?\/\//i.test(clean) || clean.startsWith('data:') || clean.startsWith('../') || clean.startsWith('/')) return clean;
    if (clean.startsWith('backend/')) return '../' + clean;
    if (clean.startsWith('uploads/')) return '../backend/' + clean;
    return '../frontend/' + clean.replace(/^\/+/, '');
  },

  toast(message, type = 'success') {
    let host = document.getElementById('adminToastHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'adminToastHost';
      document.body.appendChild(host);
    }
    const el = document.createElement('div');
    el.className = `alert alert-${type === 'error' ? 'danger' : 'success'} shadow-sm py-2 px-3 mb-0 d-flex align-items-center justify-content-between gap-2`;
    el.style.fontSize = '0.86rem';
    el.innerHTML = `<span>${this.esc(message)}</span>`;
    host.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  },

  paginate(items, page = 1, perPage = 10) {
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / perPage));
    const current = Math.min(Math.max(1, page), pages);
    const slice = items.slice((current - 1) * perPage, current * perPage);
    return { items: slice, total, pages, current };
  },
};
