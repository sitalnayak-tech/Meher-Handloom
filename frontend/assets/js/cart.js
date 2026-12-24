/**
 * MEHER HANDLOOM — Cart JavaScript
 * Uses localStorage for instant UI, syncs with backend API (/api/cart) when available.
 */

'use strict';

/* ============================================================
   CART STATE
   ============================================================ */
const MeherCart = {
  STORAGE_KEY: 'meher_cart',
  _initialized: false,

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

  /* ---- NORMALIZATION & API SYNC ---- */

  _mapServerItem(si) {
    const price = parseFloat(si.price || 0);
    const orig  = parseFloat(si.original_price || 0);
    const variant = [si.fabric, si.color].filter(Boolean).join(' • ');
    return {
      id:            String(si.product_id),
      cartItemId:    Number(si.id),
      slug:          si.slug || String(si.product_id),
      name:          si.name || 'Sambalpuri Handloom',
      price:         price,
      originalPrice: orig > price ? orig : 0,
      discountPct:   parseInt(si.discount_pct || 0, 10),
      description:   si.short_desc || '',
      variant:       variant,
      image:         si.image || '',
      qty:           parseInt(si.qty || 1, 10),
      maxQty:        Math.min(10, Math.max(1, parseInt(si.stock_qty || 10, 10))),
      stockQty:      parseInt(si.stock_qty ?? 10, 10),
    };
  },

  async syncFromServer() {
    if (!window.MeherAPI) return;
    try {
      const res = await MeherAPI.cart.get();
      if (!res.ok || !res.data?.success) return;

      const serverItems = res.data.data?.cart?.items || [];
      if (serverItems.length > 0) {
        const localById = new Map(this.items.map(i => [String(i.id), i]));
        const merged = serverItems.map(si => {
          const mapped = this._mapServerItem(si);
          const local  = localById.get(mapped.id);
          if (local) {
            mapped.category = local.category || mapped.category || '';
            if (!mapped.image && local.image) mapped.image = local.image;
          }
          return mapped;
        });
        this.items = merged;
      } else if (this.items.length > 0) {
        // Push local items into server session if server cart is empty
        for (const item of this.items) {
          const pid = parseInt(item.id, 10);
          if (pid > 0) {
            await MeherAPI.cart.add({ product_id: pid, qty: item.qty });
          }
        }
        const refreshed = await MeherAPI.cart.get();
        const refreshedItems = refreshed.data?.data?.cart?.items || [];
        if (refreshedItems.length > 0) {
          this.items = refreshedItems.map(si => this._mapServerItem(si));
        }
      }
    } catch {
      // Offline / API unreachable — localStorage remains active
    }
  },

  /* ---- CRUD ---- */

  async add(product) {
    const authed = await window.MeherAuth?.requireAuth({
      type: 'cart',
      product,
      message: 'Please login to add this product to your shopping bag.',
    });
    if (!authed) return false;

    const cart = this.items;
    const pid = String(product.id);
    const existing = cart.find(i => String(i.id) === pid);
    const addQty = Math.max(1, parseInt(product.qty || 1, 10));
    const stockMax = parseInt(product.stockQty || product.maxQty || 10, 10);
    const limit = Math.min(10, Math.max(1, stockMax));

    if (existing) {
      if (existing.qty >= limit) {
        MeherToast.warning('Maximum Quantity Reached', `Only ${limit} unit(s) can be added for this item.`);
        return false;
      }
      existing.qty = Math.min(existing.qty + addQty, limit);
    } else {
      cart.push({
        id:            pid,
        slug:          product.slug || pid,
        name:          product.name,
        price:         parseFloat(product.price || 0),
        originalPrice: parseFloat(product.originalPrice || 0),
        discountPct:   parseInt(product.discountPct || 0, 10),
        description:   product.description || '',
        category:      product.category || '',
        image:         product.image || '',
        variant:       product.variant || '',
        qty:           Math.min(addQty, limit),
        maxQty:        limit,
        stockQty:      stockMax,
      });
    }

    this.items = cart;
    this.animateCartIcon();
    MeherToast.success('Added to Bag', product.name);

    // Sync with backend API
    const numericId = parseInt(pid, 10);
    if (window.MeherAPI && numericId > 0) {
      MeherAPI.cart.add({ product_id: numericId, qty: addQty }).then(res => {
        if (res.status === 401) {
          window.MeherAuth?.clearClientState();
          return;
        }
        if (res.ok && res.data?.success) {
          const serverItems = res.data.data?.cart?.items || [];
          if (serverItems.length) {
            this.items = serverItems.map(si => this._mapServerItem(si));
          }
        }
      }).catch(() => {});
    }

    return true;
  },

  async buyNow(product, triggerBtn = null) {
    const authed = await window.MeherAuth?.requireAuth({
      type: 'buyNow',
      product,
      message: 'Please login to continue to checkout.',
    });
    if (!authed) return false;

    if (triggerBtn) triggerBtn.disabled = true;

    // Add product without overwriting existing cart items and without opening drawer
    const cart = this.items;
    const pid = String(product.id);
    const existing = cart.find(i => String(i.id) === pid);
    const addQty = Math.max(1, parseInt(product.qty || 1, 10));
    const stockMax = parseInt(product.stockQty || product.maxQty || 10, 10);
    const limit = Math.min(10, Math.max(1, stockMax));

    if (existing) {
      if (existing.qty < limit) {
        existing.qty = Math.min(existing.qty + addQty, limit);
      }
    } else {
      cart.push({
        id:            pid,
        slug:          product.slug || pid,
        name:          product.name,
        price:         parseFloat(product.price || 0),
        originalPrice: parseFloat(product.originalPrice || 0),
        discountPct:   parseInt(product.discountPct || 0, 10),
        description:   product.description || '',
        category:      product.category || '',
        image:         product.image || '',
        variant:       product.variant || '',
        qty:           Math.min(addQty, limit),
        maxQty:        limit,
        stockQty:      stockMax,
      });
    }

    this.items = cart;

    const numericId = parseInt(pid, 10);
    if (window.MeherAPI && numericId > 0) {
      try {
        const res = await MeherAPI.cart.add({ product_id: numericId, qty: addQty });
        if (res.ok && res.data?.success) {
          const serverItems = res.data.data?.cart?.items || [];
          if (serverItems.length) {
            this.items = serverItems.map(si => this._mapServerItem(si));
          }
        }
      } catch {}
    }

    await this.proceedToCheckout();
    if (triggerBtn) triggerBtn.disabled = false;
  },

  remove(id) {
    const targetId = String(id);
    const existing = this.items.find(i => String(i.id) === targetId);
    this.items = this.items.filter(i => String(i.id) !== targetId);
    MeherToast.info('Removed from Bag', existing ? existing.name : '');

    if (window.MeherAPI && existing?.cartItemId) {
      MeherAPI.cart.remove(existing.cartItemId).catch(() => {});
    }
    return this;
  },

  updateQty(id, qty) {
    const targetId = String(id);
    const cart = this.items;
    const item = cart.find(i => String(i.id) === targetId);
    if (!item) return this;

    if (qty <= 0) {
      return this.remove(targetId);
    }

    const limit = Math.min(10, Math.max(1, item.maxQty || item.stockQty || 10));
    if (qty > limit) {
      MeherToast.warning('Stock Limit', `Only ${limit} unit(s) available.`);
      return this;
    }

    item.qty = qty;
    this.items = cart;

    if (window.MeherAPI && item.cartItemId) {
      MeherAPI.cart.update(item.cartItemId, { qty }).catch(() => {});
    }
    return this;
  },

  async saveForLater(id) {
    const targetId = String(id);
    const item = this.items.find(i => String(i.id) === targetId);
    if (!item) return;

    if (window.MeherWishlist) {
      MeherWishlist.add({
        id:       item.id,
        name:     item.name,
        price:    item.price,
        image:    item.image,
        category: item.category || 'Sambalpuri Handloom',
      });
    }

    const numericId = parseInt(item.id, 10);
    if (window.MeherAPI && numericId > 0) {
      try {
        const me = JSON.parse(localStorage.getItem('meher_user') || 'null');
        if (me?.loggedIn) {
          await MeherAPI.wishlist.toggle({ product_id: numericId });
        }
      } catch {}
    }

    this.remove(targetId);
    MeherToast.success('Saved for Later', `${item.name} moved to your Wishlist.`);
  },

  clear() {
    this.items = [];
    if (window.MeherAPI) {
      MeherAPI.cart.clear().catch(() => {});
    }
    return this;
  },

  /* ---- COMPUTED ---- */

  count() {
    return this.items.reduce((sum, i) => sum + (parseInt(i.qty, 10) || 0), 0);
  },

  subtotal() {
    return this.items.reduce((sum, i) => sum + (parseFloat(i.price || 0) * (parseInt(i.qty, 10) || 0)), 0);
  },

  mrpTotal() {
    return this.items.reduce((sum, i) => {
      const price = parseFloat(i.price || 0);
      const orig  = parseFloat(i.originalPrice || 0);
      const unitMrp = orig > price ? orig : price;
      return sum + (unitMrp * (parseInt(i.qty, 10) || 0));
    }, 0);
  },

  productDiscount() {
    return Math.max(0, this.mrpTotal() - this.subtotal());
  },

  shipping() {
    const sub = this.subtotal();
    if (sub <= 0) return 0;
    return sub >= 999 ? 0 : 99;
  },

  total(discount = 0, shipping = 0) {
    return Math.max(0, this.subtotal() - discount + shipping);
  },

  /* ---- SYNC ---- */

  syncUI() {
    this.updateBadge();
    this.renderDrawer();
    this.renderCartPage();
    this.renderOrderSummary();
  },

  updateBadge() {
    const count = this.count();
    document.querySelectorAll('.cart-badge').forEach(badge => {
      badge.textContent = count;
      badge.classList.toggle('visible', count > 0);
    });
  },

  animateCartIcon() {
    document.querySelectorAll('.cart-action-btn').forEach(btn => {
      btn.classList.add('cart-bounce');
      btn.addEventListener('animationend', () => btn.classList.remove('cart-bounce'), { once: true });
    });
  },

  /* ---- DRAWER ---- */

  openDrawer() {
    const drawer  = document.getElementById('cartDrawer');
    const overlay = document.getElementById('cartDrawerOverlay');
    if (!drawer) return;

    this.renderDrawer();
    drawer.classList.add('open');
    overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
  },

  closeDrawer() {
    document.getElementById('cartDrawer')?.classList.remove('open');
    document.getElementById('cartDrawerOverlay')?.classList.remove('open');
    document.body.style.overflow = '';
  },

  renderDrawer() {
    const body = document.getElementById('cartDrawerBody');
    const footer = document.getElementById('cartDrawerFooter');
    const countEl = document.getElementById('cartDrawerCount');
    if (!body) return;

    const cart = this.items;
    if (countEl) {
      const c = this.count();
      countEl.textContent = c ? `(${c})` : '';
    }

    if (!cart.length) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon"><i class="bi bi-bag-x"></i></div>
          <div class="cart-empty-text">Your bag is empty</div>
          <p class="cart-empty-sub">Add some beautiful Sambalpuri handloom pieces to get started.</p>
          <a href="${this._shopLink()}" class="btn btn-primary" onclick="MeherCart.closeDrawer()">
            <i class="bi bi-bag"></i> Shop Now
          </a>
        </div>
      `;
      if (footer) footer.style.display = 'none';
      return;
    }

    if (footer) footer.style.display = '';

    body.innerHTML = cart.map(item => `
      <div class="cart-item" data-id="${item.id}">
        <img
          src="${this._resolveImage(item.image)}"
          alt="${item.name}"
          class="cart-item-img"
          onerror="this.src='${this._placeholder()}'"
        >
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          ${item.variant ? `<div class="cart-item-variant">${item.variant}</div>` : ''}
          <div class="cart-item-price">${MeherUtils.formatPrice(item.price * item.qty)}</div>
          <div class="cart-item-controls">
            <button class="qty-btn" onclick="MeherCart.updateQty('${item.id}', ${item.qty - 1})" aria-label="Decrease">
              <i class="bi bi-dash"></i>
            </button>
            <span class="qty-value">${item.qty}</span>
            <button class="qty-btn" onclick="MeherCart.updateQty('${item.id}', ${item.qty + 1})" aria-label="Increase">
              <i class="bi bi-plus"></i>
            </button>
          </div>
        </div>
        <button class="cart-item-remove" onclick="MeherCart.remove('${item.id}')" aria-label="Remove">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
    `).join('');

    this._updateDrawerTotals();
  },

  _updateDrawerTotals() {
    const sub = this.subtotal();
    const shipping = this.shipping();
    const discount = this._getCartDiscount();
    const total = this.total(discount, shipping);

    const setEl = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setEl('cartSubtotal', MeherUtils.formatPrice(sub));
    setEl('cartShipping', shipping === 0 ? 'FREE' : MeherUtils.formatPrice(shipping));
    setEl('cartTotal', MeherUtils.formatPrice(total));
  },

  /* ---- CART PAGE ---- */

  renderCartPage() {
    const listEl    = document.getElementById('cartItemsList');
    const tableBody = document.getElementById('cartTableBody');
    if (!listEl && !tableBody) return;

    const cart = this.items;
    const emptyState  = document.getElementById('cartEmptyState');
    const cartContent = document.getElementById('cartContent');

    if (!cart.length) {
      if (emptyState) emptyState.style.display = '';
      if (cartContent) cartContent.style.display = 'none';
      this._updateCartPageTotals();
      return;
    }

    if (emptyState) emptyState.style.display = 'none';
    if (cartContent) cartContent.style.display = '';

    if (listEl) {
      listEl.innerHTML = cart.map(item => {
        const price    = parseFloat(item.price || 0);
        const orig     = parseFloat(item.originalPrice || 0);
        const hasDisc  = orig > price;
        const discPct  = item.discountPct || (hasDisc ? Math.round(((orig - price) / orig) * 100) : 0);
        const slug     = encodeURIComponent(item.slug || item.id);
        const itemHref = `product-details.html?id=${slug}`;
        const stockQty = parseInt(item.stockQty ?? item.maxQty ?? 10, 10);
        const stockText = stockQty <= 0
          ? '<span class="cart-stock-badge out">Out of Stock</span>'
          : (stockQty <= 5
              ? `<span class="cart-stock-badge low">Only ${stockQty} left</span>`
              : '<span class="cart-stock-badge in">In Stock</span>');

        return `
          <article class="cart-page-item" data-id="${item.id}">
            <a href="${itemHref}" class="cart-page-item-media">
              <img src="${this._resolveImage(item.image)}" alt="${item.name}"
                class="cart-page-img" onerror="this.src='${this._placeholder()}'">
            </a>

            <div class="cart-page-item-details">
              <div class="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                <div>
                  <a href="${itemHref}" class="cart-page-name">${item.name}</a>
                  ${item.variant ? `<div class="cart-page-variant">${item.variant}</div>` : ''}
                  ${item.description ? `<p class="cart-page-desc">${MeherUtils.truncate(item.description, 110)}</p>` : ''}
                </div>
                ${stockText}
              </div>

              <div class="cart-page-pricing">
                <span class="cart-page-price">${MeherUtils.formatPrice(price * item.qty)}</span>
                ${hasDisc ? `<span class="cart-page-mrp">${MeherUtils.formatPrice(orig * item.qty)}</span>` : ''}
                ${discPct > 0 ? `<span class="cart-page-disc">${discPct}% Off</span>` : ''}
                ${item.qty > 1 ? `<span class="cart-page-unit">(${MeherUtils.formatPrice(price)} each)</span>` : ''}
              </div>

              <div class="cart-page-actions">
                <div class="qty-selector" aria-label="Quantity">
                  <button type="button" class="qty-btn" onclick="MeherCart.updateQty('${item.id}', ${item.qty - 1})" aria-label="Decrease quantity">
                    <i class="bi bi-dash"></i>
                  </button>
                  <span class="qty-value">${item.qty}</span>
                  <button type="button" class="qty-btn" onclick="MeherCart.updateQty('${item.id}', ${item.qty + 1})" aria-label="Increase quantity">
                    <i class="bi bi-plus"></i>
                  </button>
                </div>

                <div class="cart-page-links">
                  <button type="button" class="cart-action-link" onclick="MeherCart.saveForLater('${item.id}')">
                    <i class="bi bi-heart"></i> Save for Later
                  </button>
                  <span class="cart-action-sep">|</span>
                  <button type="button" class="cart-action-link remove" onclick="MeherCart.remove('${item.id}')">
                    <i class="bi bi-trash3"></i> Remove
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      }).join('');
    } else if (tableBody) {
      tableBody.innerHTML = cart.map(item => `
        <tr class="cart-table-row" data-id="${item.id}">
          <td>
            <div class="d-flex align-items-center gap-3">
              <img src="${this._resolveImage(item.image)}" alt="${item.name}"
                class="cart-page-img" onerror="this.src='${this._placeholder()}'">
              <div>
                <div class="cart-page-name">${item.name}</div>
                ${item.variant ? `<div class="cart-item-variant">${item.variant}</div>` : ''}
              </div>
            </div>
          </td>
          <td>${MeherUtils.formatPrice(item.price)}</td>
          <td>
            <div class="qty-selector">
              <button class="qty-btn" onclick="MeherCart.updateQty('${item.id}', ${item.qty - 1})"><i class="bi bi-dash"></i></button>
              <span class="qty-value">${item.qty}</span>
              <button class="qty-btn" onclick="MeherCart.updateQty('${item.id}', ${item.qty + 1})"><i class="bi bi-plus"></i></button>
            </div>
          </td>
          <td>${MeherUtils.formatPrice(item.price * item.qty)}</td>
          <td>
            <button class="btn-icon btn-sm text-muted" onclick="MeherCart.remove('${item.id}')"><i class="bi bi-trash"></i></button>
          </td>
        </tr>
      `).join('');
    }

    this._updateCartPageTotals();
  },

  _updateCartPageTotals() {
    const mrp         = this.mrpTotal();
    const prodDisc    = this.productDiscount();
    const sub         = this.subtotal();
    const couponDisc  = this._getCartDiscount();
    const shipping    = this.shipping();
    const total       = this.total(couponDisc, shipping);
    const totalSaved  = prodDisc + couponDisc;
    const count       = this.count();

    const setEl = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setEl('pageCartMrp', MeherUtils.formatPrice(mrp));
    setEl('pageCartProductDiscount', prodDisc > 0 ? '- ' + MeherUtils.formatPrice(prodDisc) : '₹0');
    setEl('pageCartSubtotal', MeherUtils.formatPrice(sub));
    setEl('pageCartShipping', shipping === 0 ? 'FREE' : MeherUtils.formatPrice(shipping));
    setEl('pageCartDiscount', couponDisc > 0 ? '- ' + MeherUtils.formatPrice(couponDisc) : '—');
    setEl('pageCartTotal', MeherUtils.formatPrice(total));
    setEl('pageCartCount', count ? `(${count})` : '');
    setEl('pageCartCount2', `${count} item${count !== 1 ? 's' : ''}`);

    const savingsEl = document.getElementById('pageCartSavings');
    if (savingsEl) {
      if (totalSaved > 0) {
        savingsEl.style.display = '';
        savingsEl.innerHTML = `<i class="bi bi-tag-fill"></i> You will save <strong>${MeherUtils.formatPrice(totalSaved)}</strong> on this order`;
      } else {
        savingsEl.style.display = 'none';
      }
    }

    // Sync active coupon pill on cart page
    const activeCode = sessionStorage.getItem('meher_coupon');
    const pill       = document.getElementById('appliedCouponPill');
    const codeSpan   = document.getElementById('appliedCouponCode');
    const couponForm = document.getElementById('couponForm');
    if (pill && codeSpan) {
      if (activeCode && couponDisc > 0) {
        pill.style.display = 'flex';
        codeSpan.textContent = activeCode;
        if (couponForm) couponForm.style.display = 'none';
      } else {
        pill.style.display = 'none';
        if (couponForm) couponForm.style.display = '';
      }
    }
  },

  _getCartDiscount() {
    const code = sessionStorage.getItem('meher_coupon');
    if (!code) return 0;
    const stored = parseFloat(sessionStorage.getItem('meher_coupon_discount') || '0');
    if (stored > 0) return Math.min(stored, this.subtotal());

    const coupons = MeherCoupon.COUPONS;
    const c = coupons[code.toUpperCase()];
    if (!c) return 0;
    return c.fixed ? Math.min(c.fixed, this.subtotal()) : Math.round(this.subtotal() * c.discount);
  },

  async proceedToCheckout() {
    const cart = this.items;
    if (!cart.length) {
      MeherToast.warning('Your bag is empty', 'Please add items before proceeding to checkout.');
      return;
    }

    // Validate stock availability with backend API before navigating
    if (window.MeherAPI) {
      const btn = document.getElementById('proceedCheckoutBtn');
      if (btn) btn.disabled = true;

      const payload = {
        items: cart.map(i => ({ product_id: parseInt(i.id, 10), qty: i.qty })),
        coupon: sessionStorage.getItem('meher_coupon') || '',
      };
      const res = await MeherAPI.orders.validateCheckout(payload);

      if (btn) btn.disabled = false;

      if (res.status === 409 || res.status === 400) {
        const errs = Array.isArray(res.data?.errors) ? res.data.errors.join(' ') : res.data?.message;
        MeherToast.error('Stock / Cart Check', errs || 'Please review your bag items.');
        return;
      }
    }

    const inPages = window.location.pathname.includes('/pages/');
    window.location.href = inPages ? 'checkout.html' : 'pages/checkout.html';
  },

  /* ---- ORDER SUMMARY ---- */

  renderOrderSummary() {
    const container = document.getElementById('orderSummaryItems');
    if (!container) return;

    const cart = this.items;
    container.innerHTML = cart.map(item => `
      <div class="d-flex align-items-center gap-3 mb-3">
        <div style="position:relative; flex-shrink:0;">
          <img src="${this._resolveImage(item.image)}" alt="${item.name}"
            style="width:52px;height:65px;object-fit:cover;border-radius:8px;background:var(--color-cream);"
            onerror="this.src='${this._placeholder()}'">
          <span class="badge" style="position:absolute;top:-6px;right:-6px;background:var(--color-brand-red);color:white;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.65rem;font-weight:700;">${item.qty}</span>
        </div>
        <div class="flex-1 min-w-0">
          <div class="fw-600 text-sm" style="line-height:1.3;">${MeherUtils.truncate(item.name, 40)}</div>
          ${item.variant ? `<div class="text-xs text-muted">${item.variant}</div>` : ''}
        </div>
        <div class="fw-700 text-sm">${MeherUtils.formatPrice(item.price * item.qty)}</div>
      </div>
    `).join('');

    const sub = this.subtotal();
    const shipping = this.shipping();
    const discount = this._getCartDiscount();
    const total = this.total(discount, shipping);

    ['orderSubtotal', 'checkoutSubtotal'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = MeherUtils.formatPrice(sub);
    });

    ['orderShipping', 'checkoutShipping'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = shipping === 0 ? 'FREE' : MeherUtils.formatPrice(shipping);
    });

    ['orderDiscount', 'checkoutDiscount'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = discount > 0 ? '- ' + MeherUtils.formatPrice(discount) : '—';
    });

    ['orderTotal', 'checkoutTotal'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = MeherUtils.formatPrice(total);
    });
  },

  /* ---- HELPERS ---- */

  _resolveImage(src) {
    if (!src) return this._placeholder();
    const path = String(src).trim();
    const inPages = window.location.pathname.includes('/pages/');
    if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('/')) return path;
    if (path.startsWith('backend/')) return (inPages ? '../../' : '../') + path;
    if (path.startsWith('uploads/')) return (inPages ? '../../backend/' : '../backend/') + path;
    if (inPages && path.startsWith('assets/')) return '../' + path;
    if (!inPages && path.startsWith('../assets/')) return path.slice(3);
    return path;
  },

  _placeholder() {
    return 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'80\' height=\'100\' viewBox=\'0 0 80 100\'%3E%3Crect width=\'80\' height=\'100\' fill=\'%23EDE5D5\'/%3E%3Ctext x=\'40\' y=\'50\' text-anchor=\'middle\' dominant-baseline=\'middle\' fill=\'%23A89580\' font-size=\'24\'%3E🛍%3C/text%3E%3C/svg%3E';
  },

  _shopLink() {
    const isRoot = !window.location.pathname.includes('/pages/');
    return isRoot ? 'pages/shop.html' : 'shop.html';
  },

  /* ---- INIT ---- */

  _extractProductFromButton(btn) {
    return {
      id:            btn.dataset.productId || MeherUtils.uid(),
      slug:          btn.dataset.productSlug || btn.dataset.productId || '',
      name:          btn.dataset.productName || 'Product',
      price:         parseFloat(btn.dataset.productPrice || '0'),
      originalPrice: parseFloat(btn.dataset.productOriginalPrice || '0'),
      discountPct:   parseInt(btn.dataset.productDiscount || '0', 10),
      image:         btn.dataset.productImage || '',
      category:      btn.dataset.productCategory || '',
      variant:       btn.dataset.productVariant || '',
      description:   btn.dataset.productDesc || '',
      stockQty:      parseInt(btn.dataset.productStock || '10', 10),
    };
  },

  init() {
    this.syncUI();

    if (!this._initialized) {
      this._initialized = true;
      document.querySelectorAll('[data-cart-open]').forEach(btn => {
        btn.addEventListener('click', () => this.openDrawer());
      });
      document.getElementById('cartDrawerClose')?.addEventListener('click', () => this.closeDrawer());
      document.getElementById('cartDrawerOverlay')?.addEventListener('click', () => this.closeDrawer());

      // Event delegation so dynamically rendered/filtered/sorted cards always work
      document.addEventListener('click', async (e) => {
        const addBtn = e.target.closest('[data-add-to-cart]');
        if (addBtn && !addBtn.disabled) {
          e.preventDefault();
          const productData = this._extractProductFromButton(addBtn);
          if (await this.add(productData)) {
            this.openDrawer();
          }
          return;
        }

        const buyBtn = e.target.closest('[data-buy-now]');
        if (buyBtn && !buyBtn.disabled) {
          e.preventDefault();
          const productData = this._extractProductFromButton(buyBtn);
          await this.buyNow(productData, buyBtn);
        }
      });

      this.syncFromServer();
    }
  },
};

/* ============================================================
   COUPON HANDLING — connected to backend API
   ============================================================ */
const MeherCoupon = {
  COUPONS: {
    'MEHER10':   { discount: 0.10, label: '10% off' },
    'ODISHA15':  { discount: 0.15, label: '15% off' },
    'FIRST20':   { discount: 0.20, label: '20% off for first order' },
    'HANDLOOM':  { discount: 0.12, label: '12% off' },
    'FLAT100':   { discount: 0, label: '₹100 off', fixed: 100 },
  },

  async apply(code) {
    const subtotal = MeherCart.subtotal();
    if (subtotal <= 0) {
      MeherToast.warning('Bag is empty', 'Add items before applying a coupon.');
      return false;
    }

    if (window.MeherAPI) {
      const res = await MeherAPI.coupons.validate({ code, subtotal });
      if (res.ok && res.data.success) {
        sessionStorage.setItem('meher_coupon', code.toUpperCase().trim());
        sessionStorage.setItem('meher_coupon_discount', res.data.data.discount);
        MeherToast.success('Coupon Applied!', res.data.data.label + ' has been applied.');
        MeherCart.syncUI();
        return true;
      } else if (res.status !== 0) {
        MeherToast.error('Invalid Coupon', res.data.message || 'Please check the code and try again.');
        return false;
      }
    }

    // Fallback when API unreachable
    const coupon = this.COUPONS[code.toUpperCase().trim()];
    if (!coupon) {
      MeherToast.error('Invalid Coupon', 'Please check the code and try again.');
      return false;
    }
    const discVal = coupon.fixed ? coupon.fixed : Math.round(subtotal * coupon.discount);
    sessionStorage.setItem('meher_coupon', code.toUpperCase().trim());
    sessionStorage.setItem('meher_coupon_discount', String(discVal));
    MeherToast.success('Coupon Applied!', `${coupon.label} has been applied.`);
    MeherCart.syncUI();
    return true;
  },

  remove() {
    sessionStorage.removeItem('meher_coupon');
    sessionStorage.removeItem('meher_coupon_discount');
    MeherCart.syncUI();
    MeherToast.info('Coupon Removed', '');
  },

  getActive() {
    const code = sessionStorage.getItem('meher_coupon');
    return code ? { code } : null;
  },
};

/* Coupon form */
document.getElementById('couponForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = e.target.querySelector('[name="coupon"]') || document.getElementById('couponInput');
  if (input && input.value.trim()) await MeherCoupon.apply(input.value.trim());
});

document.getElementById('couponApplyBtn')?.addEventListener('click', async () => {
  const input = document.getElementById('couponInput');
  if (input && input.value.trim()) await MeherCoupon.apply(input.value.trim());
});

document.getElementById('couponRemoveBtn')?.addEventListener('click', () => {
  MeherCoupon.remove();
});

/* ============================================================
   INIT ON DOM READY
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  MeherCart.init();
});
