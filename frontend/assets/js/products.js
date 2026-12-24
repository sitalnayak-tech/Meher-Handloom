/**
 * MEHER HANDLOOM — Products JavaScript
 * Loads products from the backend API.
 * Falls back to demo data if the backend is unreachable.
 */

'use strict';

/* ============================================================
   FALLBACK DEMO DATA (used when API is unreachable)
   ============================================================ */
function resolveMeherImagePath(src) {
  const fallback = 'assets/images/products/pasapali-sambalpuri.jpg';
  const path = String(src || '').trim() || fallback;
  const inPages = window.location.pathname.includes('/pages/');
  if (/^(https?:)?\/\//i.test(path) || path.startsWith('data:') || path.startsWith('/')) {
    return path;
  }
  if (path.startsWith('backend/')) {
    return (inPages ? '../../' : '../') + path;
  }
  if (path.startsWith('uploads/')) {
    return (inPages ? '../../backend/' : '../backend/') + path;
  }
  if (path.startsWith('assets/') && inPages) {
    return '../' + path;
  }
  return path;
}

const MEHER_PRODUCTS_DEMO = [
  // ── Sambalpuri Sarees ─────────────────────────────────────────────────────
  { id: 1,  name: 'Pasapali Sambalpuri Saree',         slug: 'pasapali-sambalpuri-saree',         category_name: 'Sambalpuri Sarees', category_slug: 'sambalpuri-sarees', price: 4200,  original_price: 5000,  discount_pct: 16, avg_rating: 4.8, review_count: 124, stock_qty: 25, is_new_arrival: 0, is_bestseller: 1, is_featured: 1,
    primary_image: 'assets/images/products/pasapali-sambalpuri.jpg',
    description: 'Authentic handwoven Sambalpuri saree featuring the iconic Pasapali ikat pattern.', fabric: 'Cotton-Silk Blend', color: 'Red & Black', weave_type: 'Ikat' },

  { id: 2,  name: 'Bomkai Sambalpuri Saree',           slug: 'bomkai-sambalpuri-saree',           category_name: 'Sambalpuri Sarees', category_slug: 'sambalpuri-sarees', price: 3800,  original_price: 4500,  discount_pct: 16, avg_rating: 4.6, review_count: 89,  stock_qty: 18, is_new_arrival: 1, is_bestseller: 0, is_featured: 1,
    primary_image: 'assets/images/products/bomkai-sambalpuri.jpg',
    description: 'Bomkai Sambalpuri saree with intricate temple motifs and traditional floral patterns.', fabric: 'Cotton', color: 'Blue & Gold', weave_type: 'Extra-weft' },

  { id: 3,  name: 'Bapta Sambalpuri Silk Saree',       slug: 'bapta-sambalpuri-silk-saree',       category_name: 'Sambalpuri Sarees', category_slug: 'sambalpuri-sarees', price: 7500,  original_price: 8800,  discount_pct: 15, avg_rating: 4.9, review_count: 56,  stock_qty: 10, is_new_arrival: 0, is_bestseller: 1, is_featured: 1,
    primary_image: 'assets/images/products/sambalpuri-heritage-silk.jpg',
    description: 'Premium Bapta Sambalpuri saree in pure mulberry silk with double-ikat weaving technique.', fabric: 'Mulberry Silk', color: 'Maroon & Gold', weave_type: 'Ikat Double' },

  // ── Cotton Sarees ─────────────────────────────────────────────────────────
  { id: 4,  name: 'Ikkat Cotton Saree',                slug: 'ikkat-cotton-saree',                category_name: 'Cotton Sarees',     category_slug: 'cotton-sarees',     price: 1850,  original_price: 2200,  discount_pct: 16, avg_rating: 4.5, review_count: 203, stock_qty: 42, is_new_arrival: 0, is_bestseller: 1, is_featured: 1,
    primary_image: 'assets/images/products/saktapar-sambalpuri.jpg',
    description: 'Soft handloom cotton saree with fresh ikkat patterns, perfect for daily wear and office.', fabric: 'Handspun Cotton', color: 'Green & White', weave_type: 'Plain Weave' },

  { id: 5,  name: 'Khadi Cotton Tant Saree',           slug: 'khadi-cotton-tant-saree',           category_name: 'Cotton Sarees',     category_slug: 'cotton-sarees',     price: 1400,  original_price: null,  discount_pct: 0,  avg_rating: 4.3, review_count: 97,  stock_qty: 30, is_new_arrival: 1, is_bestseller: 0, is_featured: 0,
    primary_image: 'assets/images/products/sambalpuri-ikat-detail.jpg',
    description: 'Pure hand-spun Khadi cotton saree with natural softness and breathability.', fabric: 'Khadi Cotton', color: 'Off White', weave_type: 'Hand-spun' },

  // ── Silk Sarees ───────────────────────────────────────────────────────────
  { id: 6,  name: 'Tussar Silk Saree',                 slug: 'tussar-silk-saree',                 category_name: 'Silk Sarees',       category_slug: 'silk-sarees',       price: 5500,  original_price: 6500,  discount_pct: 15, avg_rating: 4.7, review_count: 78,  stock_qty: 15, is_new_arrival: 0, is_bestseller: 0, is_featured: 1,
    primary_image: 'assets/images/products/tussar-sambalpuri-silk.jpg',
    description: 'Luxurious raw Tussar silk saree with natural sheen and hand-embroidered motifs along the border.', fabric: 'Raw Tussar Silk', color: 'Cream & Gold', weave_type: 'Hand-woven' },

  { id: 7,  name: 'Kosa Silk Saree',                   slug: 'kosa-silk-saree',                   category_name: 'Silk Sarees',       category_slug: 'silk-sarees',       price: 6800,  original_price: 7800,  discount_pct: 13, avg_rating: 4.8, review_count: 45,  stock_qty: 0,  is_new_arrival: 0, is_bestseller: 0, is_featured: 0,
    primary_image: 'assets/images/products/sambalpuri-heritage-silk.jpg',
    description: 'Authentic Sambalpuri silk saree with its distinctive texture and earthy tones.', fabric: 'Sambalpuri Silk', color: 'Rust & Green', weave_type: 'Hand-woven' },

  // ── Dress Sets ────────────────────────────────────────────────────────────
  { id: 8,  name: 'Handloom Cotton Dress Set',         slug: 'handloom-cotton-dress-set',         category_name: 'Dress Sets',        category_slug: 'dress-sets',        price: 2200,  original_price: 2800,  discount_pct: 21, avg_rating: 4.6, review_count: 134, stock_qty: 22, is_new_arrival: 1, is_bestseller: 0, is_featured: 0,
    primary_image: 'assets/images/products/bomkai-extra-weft.jpg',
    description: 'A beautiful three-piece handloom cotton dress set with kurta, pant, and dupatta.', fabric: 'Handloom Cotton', color: 'Teal & White', weave_type: 'Plain' },

  { id: 9,  name: 'Sambalpuri Printed Dress Material', slug: 'sambalpuri-printed-dress-material', category_name: 'Dress Sets',        category_slug: 'dress-sets',        price: 1750,  original_price: 2000,  discount_pct: 13, avg_rating: 4.4, review_count: 67,  stock_qty: 35, is_new_arrival: 0, is_bestseller: 0, is_featured: 0,
    primary_image: 'assets/images/products/sambalpuri-loom-weave.jpg',
    description: 'Vibrant Sambalpuri motif printed dress material for custom stitching.', fabric: 'Cotton-Linen', color: 'Orange & Black', weave_type: 'Printed' },

  // ── Fabrics ───────────────────────────────────────────────────────────────
  { id: 10, name: 'Handloom Cotton Fabric Per Meter',  slug: 'handloom-cotton-fabric-per-meter',  category_name: 'Fabrics',           category_slug: 'fabrics',           price: 350,   original_price: 420,   discount_pct: 17, avg_rating: 4.5, review_count: 189, stock_qty: 100, is_new_arrival: 0, is_bestseller: 1, is_featured: 0,
    primary_image: 'assets/images/products/sambalpuri-handloom-fabric.jpg',
    description: 'Premium quality handloom cotton fabric available per meter. Ideal for blouses, dupattas and custom garments.', fabric: 'Handloom Cotton', color: 'Natural/Assorted', weave_type: 'Plain/Striped' },

  { id: 11, name: 'Ikat Fabric Roll',                  slug: 'ikat-fabric-roll',                  category_name: 'Fabrics',           category_slug: 'fabrics',           price: 650,   original_price: 750,   discount_pct: 13, avg_rating: 4.6, review_count: 72,  stock_qty: 50, is_new_arrival: 0, is_bestseller: 0, is_featured: 0,
    primary_image: 'assets/images/products/sambalpuri-ikat-detail.jpg',
    description: 'Beautiful ikat-woven fabric available by the meter. Perfect for salwar material and blouses.', fabric: 'Cotton-Silk', color: 'Multi-colour', weave_type: 'Ikat' },

  // ── More Sambalpuri ───────────────────────────────────────────────────────
  { id: 12, name: 'Dongria Cotton Sambalpuri Saree',   slug: 'dongria-cotton-sambalpuri-saree',   category_name: 'Sambalpuri Sarees', category_slug: 'sambalpuri-sarees', price: 2900,  original_price: 3500,  discount_pct: 17, avg_rating: 4.5, review_count: 61,  stock_qty: 20, is_new_arrival: 0, is_bestseller: 0, is_featured: 0,
    primary_image: 'assets/images/products/dongria-sambalpuri.jpg',
    description: 'Nature-inspired Dongria pattern Sambalpuri saree with earthy tones and tribal motifs.', fabric: 'Cotton', color: 'Forest Green & Red', weave_type: 'Tie-dye Ikat' },
];

// Active product set — starts with demo, replaced by API data when available
let MEHER_PRODUCTS = [...MEHER_PRODUCTS_DEMO];

/* ============================================================
   PRODUCT LOADER — API with demo fallback
   ============================================================ */
const MeherProductLoader = {
  async loadAll(params = {}) {
    try {
      const res = await MeherAPI.products.list(params);
      if (res.ok && res.data.success && res.data.data?.products?.length) {
        MEHER_PRODUCTS = res.data.data.products;
        return res.data.data;
      }
    } catch {}
    return { products: MEHER_PRODUCTS_DEMO, pagination: null };
  },

  async loadFeatured() {
    try {
      const res = await MeherAPI.products.featured();
      if (res.ok && res.data.success) return res.data.data.products;
    } catch {}
    return MEHER_PRODUCTS_DEMO.filter(p => p.is_featured);
  },

  async loadNewArrivals() {
    try {
      const res = await MeherAPI.products.newArrivals();
      if (res.ok && res.data.success) return res.data.data.products;
    } catch {}
    return MEHER_PRODUCTS_DEMO.filter(p => p.is_new_arrival);
  },

  async loadBestSellers() {
    try {
      const res = await MeherAPI.products.bestSellers();
      if (res.ok && res.data.success) return res.data.data.products;
    } catch {}
    return MEHER_PRODUCTS_DEMO.filter(p => p.is_bestseller);
  },

  async loadBySlug(slug) {
    try {
      const res = await MeherAPI.products.show(slug);
      if (res.ok && res.data.success) return res.data.data.product;
    } catch {}
    return MEHER_PRODUCTS_DEMO.find(p => p.slug === slug) || null;
  },
};

/* ============================================================
   PRODUCT CARD RENDERER  (normalises both API and demo formats)
   ============================================================ */
function renderProductCard(product, options = {}) {
  const { showQuickView = true, animationDelay = 0 } = options;

  // Normalise field names (API uses snake_case, demo data matches)
  const id         = product.id;
  const name       = product.name;
  const slug       = product.slug || product.id;
  const category   = product.category_name || product.category || '';
  const price      = parseFloat(product.price || 0);
  const origPrice  = parseFloat(product.original_price || 0);
  const discount   = parseInt(product.discount_pct || product.discount || 0);
  const rating     = parseFloat(product.avg_rating || product.rating || 0);
  const reviews    = parseInt(product.review_count || product.reviews || 0);
  const inStock    = (product.stock_qty ?? product.inStock ?? 1) > 0;
  const isNew      = !!(product.is_new_arrival || product.isNew);
  const isBest     = !!(product.is_bestseller  || product.isBestseller);
  const image      = resolveMeherImagePath(product.primary_image || product.image || '');
  const fallback   = resolveMeherImagePath('assets/images/products/pasapali-sambalpuri.jpg');
  const hasDiscount = discount > 0 && origPrice > 0;
  const inPages    = window.location.pathname.includes('/pages/');
  const href       = `${inPages ? '' : 'pages/'}product-details.html?id=${encodeURIComponent(slug)}`;
  const variant    = [product.fabric, product.color].filter(Boolean).join(' • ');
  const shortDesc  = (product.short_desc || product.description || '').replace(/"/g, '&quot;');

  const isWishlisted = window.MeherWishlist?.has(id) ?? false;

  return `
    <div class="product-card" data-reveal="fade-up" data-delay="${animationDelay}" data-product-id="${id}">
      <div class="product-card-img-wrap">
        <img src="${image}" alt="${name}" class="product-card-img img-lazy loaded" loading="lazy"
          onerror="this.src='${fallback}'">

        <div class="product-badge">
          ${isBest  ? '<span class="badge-label badge-bestseller">Best Seller</span>' : ''}
          ${isNew   ? '<span class="badge-label badge-new">New</span>' : ''}
          ${hasDiscount ? `<span class="badge-label badge-sale">${discount}% Off</span>` : ''}
          ${!inStock ? '<span class="badge-label badge-handwoven" style="background:#f1efeb;color:#7A6755;">Out of Stock</span>' : ''}
        </div>

        <div class="product-card-actions">
          <button class="product-action-btn ${isWishlisted ? 'wishlisted' : ''}"
            data-wishlist-btn
            data-product-id="${id}"
            data-product-name="${name}"
            data-product-price="${price}"
            data-product-image="${image}"
            data-product-category="${category}"
            aria-label="Add to wishlist">
            <i class="bi ${isWishlisted ? 'bi-heart-fill' : 'bi-heart'}"></i>
          </button>
          ${showQuickView ? `
          <button class="product-action-btn" onclick="MeherQuickView.open(${id})" aria-label="Quick view">
            <i class="bi bi-eye"></i>
          </button>` : ''}
        </div>

        ${showQuickView ? `<button class="product-quick-view" onclick="MeherQuickView.open(${id})">Quick View</button>` : ''}
      </div>

      <div class="product-card-body">
        <div class="product-category-tag">${category}</div>
        <div class="product-name"><a href="${href}">${name}</a></div>
        <div class="product-rating">
          <div class="stars">${MeherUtils.renderStars(rating)}</div>
          <span class="rating-count">(${reviews})</span>
        </div>
        <div class="product-price">
          <span class="price-current">${MeherUtils.formatPrice(price)}</span>
          ${hasDiscount ? `<span class="price-original">${MeherUtils.formatPrice(origPrice)}</span>` : ''}
          ${hasDiscount ? `<span class="price-discount">${discount}% off</span>` : ''}
        </div>
      </div>

      <div class="product-card-footer">
        <div class="product-card-actions-row">
          <button class="btn-add-to-cart ${!inStock ? 'opacity-50' : ''}"
            data-add-to-cart
            data-product-id="${id}"
            data-product-slug="${slug}"
            data-product-name="${name}"
            data-product-price="${price}"
            data-product-original-price="${origPrice || ''}"
            data-product-discount="${discount || 0}"
            data-product-image="${image}"
            data-product-category="${category}"
            data-product-variant="${variant}"
            data-product-desc="${shortDesc}"
            data-product-stock="${product.stock_qty ?? 10}"
            ${!inStock ? 'disabled' : ''}>
            <i class="bi bi-bag-plus"></i>
            <span>${inStock ? 'Add to Bag' : 'Out of Stock'}</span>
          </button>
          ${inStock ? `
          <button class="btn-buy-now"
            data-buy-now
            data-product-id="${id}"
            data-product-slug="${slug}"
            data-product-name="${name}"
            data-product-price="${price}"
            data-product-original-price="${origPrice || ''}"
            data-product-discount="${discount || 0}"
            data-product-image="${image}"
            data-product-category="${category}"
            data-product-variant="${variant}"
            data-product-desc="${shortDesc}"
            data-product-stock="${product.stock_qty ?? 10}">
            <i class="bi bi-lightning-charge-fill"></i>
            <span>Buy Now</span>
          </button>` : ''}
        </div>
      </div>
    </div>`;
}

/* ============================================================
   QUICK VIEW MODAL
   ============================================================ */
const MeherQuickView = {
  async open(productId) {
    // Find in loaded set first, then try API
    let product = MEHER_PRODUCTS.find(p => p.id == productId)
                  || MEHER_PRODUCTS_DEMO.find(p => p.id == productId);

    if (!product) {
      product = await MeherProductLoader.loadBySlug(String(productId));
    }
    if (!product) return;

    MeherRecentlyViewed.add(product);

    const modal = document.getElementById('quickViewModal');
    if (!modal) return;

    const body = modal.querySelector('.modal-body-inner');
    if (body) body.innerHTML = this._render(product);

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';

    if (window.MeherCart)     MeherCart.init();
    if (window.MeherWishlist) MeherWishlist.syncUI();
  },

  close() {
    document.getElementById('quickViewModal')?.classList.remove('open');
    document.body.style.overflow = '';
  },

  _render(p) {
    const price     = parseFloat(p.price || 0);
    const origPrice = parseFloat(p.original_price || 0);
    const discount  = parseInt(p.discount_pct || p.discount || 0);
    const hasDisc   = discount > 0 && origPrice > 0;
    const inStock   = (p.stock_qty ?? p.inStock ?? 1) > 0;
    const rating    = parseFloat(p.avg_rating || p.rating || 0);
    const reviews   = parseInt(p.review_count || p.reviews || 0);
    const image     = resolveMeherImagePath(p.primary_image || p.image || '');
    const fallback  = resolveMeherImagePath('assets/images/products/pasapali-sambalpuri.jpg');
    const isWished  = window.MeherWishlist?.has(p.id) ?? false;

    return `
      <div class="row g-0">
        <div class="col-md-5">
          <img src="${image}" alt="${p.name}"
            style="width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:12px 0 0 12px;"
            onerror="this.src='${fallback}'">
        </div>
        <div class="col-md-7" style="padding:2rem;">
          <div class="product-category-tag">${p.category_name || p.category || ''}</div>
          <h2 style="font-family:var(--font-heading);font-size:1.6rem;font-weight:700;margin:0.5rem 0 1rem;">${p.name}</h2>
          <div class="product-rating" style="margin-bottom:1rem;">
            <div class="stars">${MeherUtils.renderStars(rating)}</div>
            <span class="rating-count">(${reviews} reviews)</span>
          </div>
          <div class="product-price-block">
            <span class="price-large">${MeherUtils.formatPrice(price)}</span>
            ${hasDisc ? `<span class="price-original">${MeherUtils.formatPrice(origPrice)}</span>` : ''}
            ${hasDisc ? `<span class="price-discount">${discount}% off</span>` : ''}
          </div>
          <p style="font-size:0.9rem;color:var(--color-text-secondary);line-height:1.75;margin:1rem 0 1.5rem;">${p.description || ''}</p>
          <table class="product-attrs" style="margin-bottom:1.5rem;">
            <tr><td>Fabric</td><td>${p.fabric || ''}</td></tr>
            <tr><td>Colour</td><td>${p.color || p.colour || ''}</td></tr>
            <tr><td>Weave</td><td>${p.weave_type || p.weave || ''}</td></tr>
            <tr><td>Availability</td><td><span style="color:${inStock ? 'var(--color-success)' : 'var(--color-error)'};">${inStock ? 'In Stock' : 'Out of Stock'}</span></td></tr>
          </table>
          <div style="display:flex;gap:0.75rem;flex-wrap:wrap;">
            <button class="btn btn-primary flex-1" data-add-to-cart
              data-product-id="${p.id}"
              data-product-name="${p.name}"
              data-product-price="${price}"
              data-product-image="${image}"
              onclick="MeherQuickView.close()"
              ${!inStock ? 'disabled' : ''}>
              <i class="bi bi-bag-plus"></i> Add to Bag
            </button>
            <button class="btn btn-outline ${isWished ? 'text-brand' : ''}"
              data-wishlist-btn
              data-product-id="${p.id}"
              data-product-name="${p.name}"
              data-product-price="${price}"
              data-product-image="${image}"
              data-product-category="${p.category_name || ''}">
              <i class="bi ${isWished ? 'bi-heart-fill' : 'bi-heart'}"></i>
            </button>
          </div>
          <a href="product-details.html?id=${encodeURIComponent(p.slug || p.id)}"
            class="btn btn-outline-gold w-full" style="margin-top:0.75rem;justify-content:center;">
            View Full Details <i class="bi bi-arrow-right"></i>
          </a>
        </div>
      </div>`;
  },
};

document.addEventListener('click', (e) => {
  if (e.target.closest('#quickViewModal') === e.target || e.target.closest('.modal-close')) {
    MeherQuickView.close();
  }
});

/* ============================================================
   RECENTLY VIEWED
   ============================================================ */
const MeherRecentlyViewed = {
  STORAGE_KEY: 'meher_recently_viewed',
  MAX_ITEMS: 8,

  add(product) {
    let list = MeherUtils.getLocal(this.STORAGE_KEY, []);
    list = list.filter(i => i.id !== product.id);
    list.unshift({
      id:    product.id,
      name:  product.name,
      price: product.price,
      image: product.primary_image || product.image || '',
      slug:  product.slug || product.id,
    });
    MeherUtils.setLocal(this.STORAGE_KEY, list.slice(0, this.MAX_ITEMS));
    this.render();
  },

  render() {
    const container = document.getElementById('recentlyViewedScroll');
    if (!container) return;
    const list = MeherUtils.getLocal(this.STORAGE_KEY, []);
    if (!list.length) {
      const section = document.getElementById('recentlyViewedSection');
      if (section) section.style.display = 'none';
      return;
    }
    container.innerHTML = list.map(item => `
      <a href="product-details.html?id=${encodeURIComponent(item.slug)}" class="scroll-row-card">
        <img src="${resolveMeherImagePath(item.image)}" alt="${item.name}"
          style="width:140px;height:175px;object-fit:cover;border-radius:8px;display:block;background:var(--color-cream);"
          onerror="this.src='${resolveMeherImagePath('assets/images/products/pasapali-sambalpuri.jpg')}'">
        <div style="padding:0.5rem 0.25rem;">
          <div style="font-size:0.8rem;font-weight:600;color:var(--color-text-primary);line-height:1.3;margin-bottom:0.25rem;">${MeherUtils.truncate(item.name, 25)}</div>
          <div style="font-size:0.85rem;font-weight:700;color:var(--color-text-primary);">${MeherUtils.formatPrice(parseFloat(item.price))}</div>
        </div>
      </a>`).join('');
  },

  init() { this.render(); },
};

document.addEventListener('DOMContentLoaded', () => { MeherRecentlyViewed.init(); });
