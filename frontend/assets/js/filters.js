/**
 * MEHER HANDLOOM — Filters & Sorting JavaScript
 * Handles left-side slide-in filter drawer, API-backed filtering, sorting, and chips
 */

'use strict';

const MeherFilters = {
  state: {
    category:     [],
    fabric:       [],
    color:        [],
    occasion:     [],
    priceMin:     0,
    priceMax:     15000,
    availability: 'all', // all | inStock
    sort:         'popular',
    search:       '',
  },

  products: [],
  filtered: [],

  init(products) {
    this.products = (products || MEHER_PRODUCTS).map(p => this._normalize(p));
    this.filtered = [...this.products];

    this._readURLParams();
    this._bindAccordions();
    this._bindFilterInputs();
    this._bindColorSwatches();
    this._bindSortSelect();
    this._bindPriceSlider();
    this._bindFilterDrawer();
    this._bindClearFilters();
    this._bindSearch();

    this.applyFilters();
  },

  _normalize(p) {
    return {
      ...p,
      _category:     p.category_name || p.category || '',
      _categorySlug: p.category_slug || '',
      _fabric:       p.fabric || '',
      _color:        p.color || '',
      _price:        parseFloat(p.price || 0),
      _inStock:      (p.stock_qty ?? (p.inStock ? 1 : 0)) > 0,
      _rating:       parseFloat(p.avg_rating ?? p.rating ?? 0),
      _isNew:        !!(p.is_new_arrival || p.isNew),
      _isBest:       !!(p.is_bestseller || p.isBestseller),
      _text:         [p.name, p.description, p.short_desc, p.fabric, p.weave_type, p.category_name, p.category].filter(Boolean).join(' ').toLowerCase(),
    };
  },

  _matchesOccasion(p, occ) {
    const t = p._text;
    const f = p._fabric.toLowerCase();
    if (occ === 'Wedding') {
      return f.includes('silk') || t.includes('bapta') || t.includes('pasapali') || t.includes('bomkai') || t.includes('wedding') || p._price >= 4000;
    }
    if (occ === 'Festive') {
      return f.includes('silk') || t.includes('festive') || t.includes('temple') || t.includes('ikat') || t.includes('sambalpuri');
    }
    if (occ === 'Casual') {
      return f.includes('cotton') || f.includes('khadi') || t.includes('daily') || t.includes('office') || t.includes('dress') || p._price < 3500;
    }
    return true;
  },

  /* ---- APPLY ---- */

  async applyFilters() {
    // Sync from backend API when available for single-category/search/sort queries, then refine locally
    let source = [...this.products];
    if (window.MeherAPI && document.getElementById('filterDrawer')) {
      try {
        const params = { per_page: 48, sort: this.state.sort };
        if (this.state.priceMin > 0) params.min_price = this.state.priceMin;
        if (this.state.priceMax < 15000) params.max_price = this.state.priceMax;
        if (this.state.availability === 'inStock') params.availability = 'inStock';
        if (this.state.search) params.search = this.state.search;
        const res = await MeherAPI.products.list(params);
        if (res.ok && res.data?.success && Array.isArray(res.data.data?.products)) {
          source = res.data.data.products.map(p => this._normalize(p));
        }
      } catch {}
    }

    let results = source;

    // Category
    if (this.state.category.length) {
      results = results.filter(p => this.state.category.includes(p._category));
    }

    // Fabric
    if (this.state.fabric.length) {
      results = results.filter(p =>
        this.state.fabric.some(f => p._fabric.toLowerCase().includes(f.toLowerCase()))
      );
    }

    // Color
    if (this.state.color.length) {
      results = results.filter(p =>
        this.state.color.some(c => p._color.toLowerCase().includes(c.toLowerCase()))
      );
    }

    // Occasion
    if (this.state.occasion.length) {
      results = results.filter(p =>
        this.state.occasion.some(occ => this._matchesOccasion(p, occ))
      );
    }

    // Price
    results = results.filter(p =>
      p._price >= this.state.priceMin && p._price <= this.state.priceMax
    );

    // Availability
    if (this.state.availability === 'inStock') {
      results = results.filter(p => p._inStock);
    }

    // Search
    if (this.state.search) {
      const q = this.state.search.toLowerCase();
      results = results.filter(p => p._text.includes(q));
    }

    // Sort
    results = this._sort(results);

    this.filtered = results;
    this._renderProducts();
    this._updateCountLabel();
    this._renderActiveChips();
  },

  _sort(products) {
    const list = [...products];
    switch (this.state.sort) {
      case 'price-asc':
        return list.sort((a, b) => a._price - b._price);
      case 'price-desc':
        return list.sort((a, b) => b._price - a._price);
      case 'newest':
        return list.sort((a, b) => (b._isNew ? 1 : 0) - (a._isNew ? 1 : 0));
      case 'rating':
        return list.sort((a, b) => b._rating - a._rating);
      case 'popular':
      default:
        return list.sort((a, b) => (b._isBest ? 1 : 0) - (a._isBest ? 1 : 0));
    }
  },

  /* ---- RENDER ---- */

  _renderProducts() {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    if (!this.filtered.length) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="text-center py-16">
            <div style="font-size:3rem;color:var(--color-beige-dark);margin-bottom:1rem;">
              <i class="bi bi-search"></i>
            </div>
            <h3 class="font-heading" style="font-size:1.5rem;margin-bottom:0.5rem;">No products found</h3>
            <p style="color:var(--color-text-muted);">Try adjusting your filters or search term.</p>
            <button class="btn btn-outline mt-4" onclick="MeherFilters.clearAll()">Clear All Filters</button>
          </div>
        </div>
      `;
      return;
    }

    grid.innerHTML = this.filtered.map((product, i) =>
      `<div class="col-6 col-md-4 col-lg-3">
        ${renderProductCard(product, { animationDelay: (i % 8) * 60 })}
      </div>`
    ).join('');

    requestAnimationFrame(() => {
      grid.querySelectorAll('[data-reveal]').forEach(el => {
        setTimeout(() => el.classList.add('revealed'), parseInt(el.dataset.delay || 0, 10));
      });
    });

    if (window.MeherWishlist) MeherWishlist.syncUI();
    if (window.MeherCart) MeherCart.init();
  },

  _updateCountLabel() {
    const el = document.getElementById('productCountLabel');
    if (el) {
      el.innerHTML = `Showing <strong>${this.filtered.length}</strong> of <strong>${this.products.length}</strong> products`;
    }
  },

  _renderActiveChips() {
    const container = document.getElementById('activeFiltersBar');
    const chips = [];

    this.state.category.forEach(c => chips.push({ label: c, type: 'category', value: c }));
    this.state.fabric.forEach(f => chips.push({ label: `Fabric: ${f}`, type: 'fabric', value: f }));
    this.state.color.forEach(c => chips.push({ label: `Colour: ${c}`, type: 'color', value: c }));
    this.state.occasion.forEach(o => chips.push({ label: `Occasion: ${o}`, type: 'occasion', value: o }));

    if (this.state.availability === 'inStock') {
      chips.push({ label: 'In Stock Only', type: 'availability', value: 'inStock' });
    }

    if (this.state.priceMin > 0 || this.state.priceMax < 15000) {
      const maxTxt = this.state.priceMax >= 15000 ? '₹15,000+' : `₹${this.state.priceMax.toLocaleString('en-IN')}`;
      chips.push({
        label: `₹${this.state.priceMin.toLocaleString('en-IN')} – ${maxTxt}`,
        type: 'price',
        value: 'price',
      });
    }

    const badge = document.getElementById('filterCountBadge');
    if (badge) {
      badge.textContent = chips.length;
      badge.style.display = chips.length ? 'inline-flex' : 'none';
    }

    if (container) {
      container.innerHTML = chips.map(chip => `
        <span class="filter-chip filter-tag-enter">
          ${chip.label}
          <button type="button" onclick="MeherFilters.removeFilter('${chip.type}', '${chip.value}')" class="chip-remove ms-1" aria-label="Remove filter">
            <i class="bi bi-x"></i>
          </button>
        </span>
      `).join('');
    }
  },

  /* ---- BIND ---- */

  _bindAccordions() {
    document.querySelectorAll('#filterDrawer .filter-title').forEach(title => {
      title.addEventListener('click', () => {
        title.closest('.filter-section')?.classList.toggle('collapsed');
      });
    });
  },

  _bindFilterInputs() {
    document.querySelectorAll('[data-filter-type]').forEach(input => {
      input.addEventListener('change', (e) => {
        const type  = e.target.dataset.filterType;
        const value = e.target.dataset.filterValue || e.target.value;

        if (type === 'inStock') {
          this.state.availability = e.target.checked ? 'inStock' : 'all';
          this._renderActiveChips();
          return;
        }

        if (!Array.isArray(this.state[type])) this.state[type] = [];
        if (e.target.checked) {
          if (!this.state[type].includes(value)) this.state[type].push(value);
        } else {
          this.state[type] = this.state[type].filter(v => v !== value);
        }
        this._renderActiveChips();
      });
    });

    document.querySelectorAll('[data-filter-availability]').forEach(input => {
      input.addEventListener('change', (e) => {
        this.state.availability = e.target.value;
        this._renderActiveChips();
      });
    });
  },

  _bindColorSwatches() {
    document.querySelectorAll('.color-swatch[data-filter-color]').forEach(btn => {
      btn.addEventListener('click', () => {
        const color = btn.dataset.filterColor;
        const idx = this.state.color.indexOf(color);
        if (idx >= 0) {
          this.state.color.splice(idx, 1);
          btn.classList.remove('selected');
          btn.setAttribute('aria-pressed', 'false');
        } else {
          this.state.color.push(color);
          btn.classList.add('selected');
          btn.setAttribute('aria-pressed', 'true');
        }
        this._renderActiveChips();
      });
    });
  },

  _bindSortSelect() {
    const select = document.getElementById('sortSelect');
    if (!select) return;
    select.addEventListener('change', (e) => {
      this.state.sort = e.target.value;
      this.applyFilters();
    });
  },

  _bindPriceSlider() {
    const minInput = document.getElementById('priceMin');
    const maxInput = document.getElementById('priceMax');
    const minLabel = document.getElementById('priceMinLabel');
    const maxLabel = document.getElementById('priceMaxLabel');

    if (minInput) {
      minInput.addEventListener('input', (e) => {
        this.state.priceMin = parseInt(e.target.value, 10);
        if (minLabel) minLabel.textContent = `₹${this.state.priceMin.toLocaleString('en-IN')}`;
      });
    }

    if (maxInput) {
      maxInput.addEventListener('input', (e) => {
        this.state.priceMax = parseInt(e.target.value, 10);
        if (maxLabel) {
          maxLabel.textContent = this.state.priceMax >= 15000 ? '₹15,000+' : `₹${this.state.priceMax.toLocaleString('en-IN')}`;
        }
      });
    }
  },

  _bindFilterDrawer() {
    const openBtn  = document.getElementById('openFilterDrawer');
    const drawer   = document.getElementById('filterDrawer');
    const overlay  = document.getElementById('filterDrawerOverlay');
    const closeBtn = document.getElementById('closeFilterDrawer');
    const applyBtn = document.getElementById('applyFiltersBtn') || document.getElementById('applyFiltersMobile');

    if (!openBtn || !drawer) return;

    const syncDrawerOffset = () => {
      const header = document.getElementById('siteHeader');
      const topOffset = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) : 72;
      drawer.style.top = `${topOffset}px`;
      drawer.style.height = `calc(100dvh - ${topOffset}px)`;
      if (overlay) {
        overlay.style.top = `${topOffset}px`;
      }
    };

    const openDrawer = () => {
      syncDrawerOffset();
      drawer.classList.add('open');
      openBtn.setAttribute('aria-expanded', 'true');
      if (window.innerWidth >= 992) {
        document.body.classList.add('filter-drawer-open-desktop');
      } else {
        overlay?.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    };

    const closeDrawer = () => {
      drawer.classList.remove('open');
      overlay?.classList.remove('open');
      document.body.classList.remove('filter-drawer-open-desktop');
      document.body.style.overflow = '';
      openBtn.setAttribute('aria-expanded', 'false');
    };

    openBtn.addEventListener('click', () => {
      if (drawer.classList.contains('open')) closeDrawer();
      else openDrawer();
    });
    closeBtn?.addEventListener('click', closeDrawer);
    overlay?.addEventListener('click', closeDrawer);

    window.addEventListener('scroll', () => {
      if (drawer.classList.contains('open')) syncDrawerOffset();
    }, { passive: true });

    document.getElementById('announcementClose')?.addEventListener('click', () => {
      setTimeout(() => {
        if (drawer.classList.contains('open')) syncDrawerOffset();
      }, 50);
    });

    window.addEventListener('resize', () => {
      if (!drawer.classList.contains('open')) return;
      syncDrawerOffset();
      if (window.innerWidth >= 992) {
        overlay?.classList.remove('open');
        document.body.style.overflow = '';
        document.body.classList.add('filter-drawer-open-desktop');
      } else {
        document.body.classList.remove('filter-drawer-open-desktop');
        overlay?.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer();
    });

    applyBtn?.addEventListener('click', async () => {
      await this.applyFilters();
      closeDrawer();
    });
  },

  _bindClearFilters() {
    document.getElementById('clearAllFilters')?.addEventListener('click', () => this.clearAll());
    document.getElementById('clearDrawerFilters')?.addEventListener('click', () => this.clearAll());
  },

  _bindSearch() {
    const searchInput = document.getElementById('productSearch');
    if (!searchInput) return;

    const url = new URL(window.location.href);
    const q = url.searchParams.get('search');
    if (q) {
      searchInput.value = q;
      this.state.search = q;
    }

    searchInput.addEventListener('input', MeherUtils.debounce((e) => {
      this.state.search = e.target.value.trim();
      this.applyFilters();
    }, 300));
  },

  _readURLParams() {
    const url = new URL(window.location.href);
    const category = url.searchParams.get('category');
    if (category) {
      this.state.category = [decodeURIComponent(category)];
      document.querySelectorAll('[data-filter-type="category"]').forEach(cb => {
        if (cb.dataset.filterValue === category) cb.checked = true;
      });
    }
    const q = url.searchParams.get('search');
    if (q) this.state.search = q;
  },

  /* ---- UTILS ---- */

  removeFilter(type, value) {
    if (Array.isArray(this.state[type])) {
      this.state[type] = this.state[type].filter(v => v !== value);
      document.querySelectorAll(`[data-filter-type="${type}"][data-filter-value="${value}"]`)
        .forEach(inp => { inp.checked = false; });
      if (type === 'color') {
        document.querySelectorAll(`.color-swatch[data-filter-color="${value}"]`)
          .forEach(sw => sw.classList.remove('selected'));
      }
    } else if (type === 'availability') {
      this.state.availability = 'all';
      document.querySelectorAll('[data-filter-type="inStock"]').forEach(inp => { inp.checked = false; });
      document.querySelectorAll('[data-filter-availability]').forEach(inp => { inp.checked = inp.value === 'all'; });
    } else if (type === 'price') {
      this.state.priceMin = 0;
      this.state.priceMax = 15000;
      const minEl = document.getElementById('priceMin');
      const maxEl = document.getElementById('priceMax');
      if (minEl) minEl.value = 0;
      if (maxEl) maxEl.value = 15000;
      const minLabel = document.getElementById('priceMinLabel');
      const maxLabel = document.getElementById('priceMaxLabel');
      if (minLabel) minLabel.textContent = '₹0';
      if (maxLabel) maxLabel.textContent = '₹15,000+';
    }

    this.applyFilters();
  },

  clearAll() {
    this.state = {
      category: [], fabric: [], color: [], occasion: [],
      priceMin: 0, priceMax: 15000,
      availability: 'all', sort: 'popular', search: '',
    };

    document.querySelectorAll('[data-filter-type], [data-filter-availability]').forEach(inp => {
      inp.checked = inp.value === 'all';
    });
    document.querySelectorAll('.color-swatch.selected').forEach(sw => {
      sw.classList.remove('selected');
      sw.setAttribute('aria-pressed', 'false');
    });

    const sortEl = document.getElementById('sortSelect');
    if (sortEl) sortEl.value = 'popular';

    const minEl = document.getElementById('priceMin');
    const maxEl = document.getElementById('priceMax');
    if (minEl) minEl.value = 0;
    if (maxEl) maxEl.value = 15000;
    const minLabel = document.getElementById('priceMinLabel');
    const maxLabel = document.getElementById('priceMaxLabel');
    if (minLabel) minLabel.textContent = '₹0';
    if (maxLabel) maxLabel.textContent = '₹15,000+';

    const searchEl = document.getElementById('productSearch');
    if (searchEl) searchEl.value = '';

    this.applyFilters();
    MeherToast.info('Filters Cleared', 'Showing all products.');
  },

  /* ---- VIEW TOGGLE ---- */

  setView(view) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;

    if (view === 'list') {
      grid.classList.remove('row-cols-2', 'row-cols-md-3', 'row-cols-lg-4');
      grid.classList.add('row-cols-1');
    } else {
      grid.classList.remove('row-cols-1');
      grid.classList.add('row-cols-2', 'row-cols-md-3', 'row-cols-lg-4');
    }

    document.querySelectorAll('.view-toggle-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
  },
};

document.querySelectorAll('.view-toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => MeherFilters.setView(btn.dataset.view));
});
