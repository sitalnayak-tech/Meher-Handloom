/**
 * MEHER HANDLOOM — Wishlist JavaScript
 * Manages wishlist state in localStorage, heart animations, wishlist page
 * NOTE: Frontend demo only. Backend integration pending.
 */

'use strict';

const MeherWishlist = {
  STORAGE_KEY: 'meher_wishlist',

  get items() {
    if (!window.MeherAuth?.isLoggedIn()) return [];
    return MeherUtils.getLocal(this.STORAGE_KEY, []);
  },

  set items(val) {
    if (!window.MeherAuth?.isLoggedIn()) {
      localStorage.removeItem(this.STORAGE_KEY);
      this.syncUI();
      return;
    }
    MeherUtils.setLocal(this.STORAGE_KEY, val);
    this.syncUI();
  },

  /* ---- CRUD ---- */

  async syncFromServer() {
    if (!window.MeherAPI || !window.MeherAuth?.isLoggedIn()) return;
    try {
      const res = await MeherAPI.wishlist.get();
      if (!res.ok || !res.data?.success) return;
      const serverItems = res.data.data?.items || res.data.data?.wishlist || [];
      if (Array.isArray(serverItems)) {
        this.items = serverItems.map(item => ({
          id:       String(item.product_id ?? item.id),
          name:     item.name || 'Product',
          price:    parseFloat(item.price || 0),
          image:    item.image || item.primary_image || '',
          category: item.category_name || item.category || '',
          addedAt:  Date.now(),
        }));
      }
    } catch {}
  },

  async add(product) {
    const authed = await window.MeherAuth?.requireAuth({
      type: 'wishlist',
      product,
      message: 'Please login to add products to your wishlist.',
    });
    if (!authed) return false;
    const list = this.items;
    if (!this.has(product.id)) {
      list.push({
        id:       product.id,
        name:     product.name,
        price:    product.price,
        image:    product.image || '',
        category: product.category || '',
        addedAt:  Date.now(),
      });
      this.items = list;
      MeherToast.success('Added to Wishlist', product.name);
      const pid = parseInt(product.id, 10);
      if (window.MeherAPI && pid > 0) {
        MeherAPI.wishlist.toggle({ product_id: pid }).then(res => {
          if (res.status === 401) {
            window.MeherAuth?.clearClientState();
          }
        }).catch(() => {});
      }
    }
    return true;
  },

  async remove(id) {
    const authed = await window.MeherAuth?.requireAuth({
      type: 'wishlist',
      product: { id },
      message: 'Please login to manage your wishlist.',
    });
    if (!authed) return false;
    this.items = this.items.filter(i => String(i.id) !== String(id));
    MeherToast.info('Removed from Wishlist', '');
    const pid = parseInt(id, 10);
    if (window.MeherAPI && pid > 0) {
      MeherAPI.wishlist.remove(pid).catch(() => {});
    }
    return true;
  },

  async toggle(product) {
    const authed = await window.MeherAuth?.requireAuth({
      type: 'wishlist',
      product,
      message: 'Please login to add products to your wishlist.',
    });
    if (!authed) return null;
    if (this.has(product.id)) {
      await this.remove(product.id);
      return false; // was removed
    } else {
      await this.add(product);
      return true; // was added
    }
  },

  has(id) {
    return this.items.some(i => String(i.id) === String(id));
  },

  count() {
    return this.items.length;
  },

  clear() {
    this.items = [];
  },

  /* ---- SYNC ---- */

  syncUI() {
    this.updateBadge();
    this.updateHeartButtons();
    this.renderWishlistPage();
  },

  updateBadge() {
    const count = this.count();
    document.querySelectorAll('.wishlist-badge').forEach(badge => {
      badge.textContent = count;
      badge.classList.toggle('visible', count > 0);
    });
  },

  updateHeartButtons() {
    document.querySelectorAll('[data-wishlist-btn]').forEach(btn => {
      const id = btn.dataset.productId;
      if (this.has(id)) {
        btn.classList.add('wishlisted');
        btn.setAttribute('aria-label', 'Remove from wishlist');
        const icon = btn.querySelector('i');
        if (icon) {
          icon.classList.remove('bi-heart');
          icon.classList.add('bi-heart-fill');
        }
      } else {
        btn.classList.remove('wishlisted');
        btn.setAttribute('aria-label', 'Add to wishlist');
        const icon = btn.querySelector('i');
        if (icon) {
          icon.classList.remove('bi-heart-fill');
          icon.classList.add('bi-heart');
        }
      }
    });
  },

  /* ---- WISHLIST PAGE ---- */

  _resolveImage(src) {
    const fallback = 'assets/images/products/pasapali-sambalpuri.jpg';
    const inPages = window.location.pathname.includes('/pages/');
    const path = String(src || '').trim() || fallback;
    if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('/')) {
      return path;
    }
    if (path.startsWith('backend/')) {
      return (inPages ? '../../' : '../') + path;
    }
    if (path.startsWith('uploads/')) {
      return (inPages ? '../../backend/' : '../backend/') + path;
    }
    if (inPages && path.startsWith('assets/')) {
      return '../' + path;
    }
    if (!inPages && path.startsWith('../assets/')) {
      return path.slice(3);
    }
    return path;
  },

  renderWishlistPage() {
    const grid = document.getElementById('wishlistGrid');
    if (!grid) return;

    const list = this.items;
    const emptyState = document.getElementById('wishlistEmpty');
    const actionsEl = document.getElementById('wishlistActions');
    const countEl = document.getElementById('wishlistCount');

    if (countEl) countEl.textContent = `${list.length} item${list.length !== 1 ? 's' : ''}`;
    if (actionsEl) actionsEl.style.display = list.length ? '' : 'none';

    if (!list.length) {
      grid.innerHTML = '';
      if (emptyState) emptyState.style.display = '';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    const fallbackImg = this._resolveImage('');
    const inPages = window.location.pathname.includes('/pages/');

    grid.innerHTML = list.map(item => {
      const imgSrc = this._resolveImage(item.image);
      const detailHref = `${inPages ? '' : 'pages/'}product-details.html?id=${encodeURIComponent(item.id)}`;
      const safeId = String(item.id).replace(/'/g, "\\'");
      const safeName = MeherUtils.escapeHtml ? MeherUtils.escapeHtml(item.name || 'Handloom Product') : (item.name || 'Handloom Product');
      const safeCategory = MeherUtils.escapeHtml ? MeherUtils.escapeHtml(item.category || 'Handloom') : (item.category || 'Handloom');

      return `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="product-card h-100" data-reveal="fade-up">
          <div class="product-card-img-wrap">
            <a href="${detailHref}" class="d-block w-100 h-100">
              <img src="${imgSrc}"
                alt="${safeName}"
                class="product-card-img"
                onerror="this.onerror=null;this.src='${fallbackImg}';"
              >
            </a>
            <div class="product-card-actions" style="opacity:1;transform:none;">
              <button
                type="button"
                class="product-action-btn"
                onclick="MeherWishlist._removeFromPage('${safeId}')"
                aria-label="Remove from wishlist"
                title="Remove from wishlist"
              >
                <i class="bi bi-trash"></i>
              </button>
            </div>
          </div>
          <div class="product-card-body">
            <div class="product-category-tag">${safeCategory}</div>
            <a href="${detailHref}" class="product-name text-decoration-none d-block">${safeName}</a>
            <div class="product-price">
              <span class="price-current">${MeherUtils.formatPrice(item.price || 0)}</span>
            </div>
          </div>
          <div class="product-card-footer">
            <button
              type="button"
              class="btn-add-to-cart"
              onclick="MeherWishlist.moveToCart('${safeId}')"
            >
              <i class="bi bi-bag-plus"></i> Add to Bag
            </button>
          </div>
        </div>
      </div>`;
    }).join('');

    // Re-trigger scroll reveal for new items
    grid.querySelectorAll('[data-reveal]').forEach(el => {
      el.classList.add('revealed');
    });
  },

  _removeFromPage(id) {
    this.remove(id);
  },

  moveToCart(id) {
    const item = this.items.find(i => String(i.id) === String(id));
    if (!item) return;

    MeherCart.add({
      id:    item.id,
      name:  item.name,
      price: item.price,
      image: this._resolveImage(item.image),
    });

    this.remove(id);
    MeherToast.success('Added to Bag', item.name);
  },

  /* ---- INIT ---- */

  init() {
    this.syncUI();

    // Delegate click on wishlist buttons
    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-wishlist-btn]');
      if (!btn) return;
      e.preventDefault();

      const product = {
        id:       btn.dataset.productId,
        name:     btn.dataset.productName || 'Product',
        price:    parseInt(btn.dataset.productPrice || '0'),
        image:    btn.dataset.productImage || '',
        category: btn.dataset.productCategory || '',
      };

      const wasAdded = await this.toggle(product);

      // Heart burst animation
      if (wasAdded === true) {
        btn.classList.add('heart-burst');
        btn.addEventListener('animationend', () => btn.classList.remove('heart-burst'), { once: true });
        this._emitParticles(btn);
      }
    });
  },

  _emitParticles(el) {
    const rect = el.getBoundingClientRect();
    const colors = ['#B01C2E', '#C9A96E', '#ff6b6b'];

    for (let i = 0; i < 6; i++) {
      const particle = document.createElement('div');
      particle.className = 'wishlist-particle';
      const angle = (i / 6) * 360;
      const distance = 30 + Math.random() * 20;
      const tx = Math.cos((angle * Math.PI) / 180) * distance;
      const ty = Math.sin((angle * Math.PI) / 180) * distance;
      particle.style.cssText = `
        left: ${rect.left + rect.width / 2}px;
        top: ${rect.top + rect.height / 2}px;
        background: ${colors[i % colors.length]};
        --tx: ${tx}px;
        --ty: ${ty}px;
        position: fixed;
        z-index: 9999;
      `;
      document.body.appendChild(particle);
      particle.addEventListener('animationend', () => particle.remove());
    }
  },
};

/* ============================================================
   INIT ON DOM READY
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  MeherWishlist.init();
});
