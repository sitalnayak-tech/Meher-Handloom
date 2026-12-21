/**
 * MEHER HANDLOOM — Navigation JavaScript
 * Handles header scroll, mobile menu, search overlay, mega menu
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initHeaderScroll();
  initMobileMenu();
  initSearchOverlay();
  initMobileAccordion();
  initActiveNavLink();
});

/* ============================================================
   HEADER SCROLL EFFECT
   ============================================================ */
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;

  let lastScroll = 0;

  const handleScroll = () => {
    const currentScroll = window.scrollY;

    if (currentScroll > 60) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    lastScroll = currentScroll;
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); // Run on init
}

/* ============================================================
   MOBILE MENU
   ============================================================ */
function initMobileMenu() {
  const toggle = document.getElementById('mobileMenuToggle');
  const nav    = document.getElementById('mobileNav');
  const overlay = document.getElementById('mobileNavOverlay');

  if (!toggle || !nav) return;

  const openMenu = () => {
    toggle.classList.add('open');
    nav.classList.add('open');
    overlay?.classList.add('open');
    document.body.style.overflow = 'hidden';
    toggle.setAttribute('aria-expanded', 'true');
  };

  const closeMenu = () => {
    toggle.classList.remove('open');
    nav.classList.remove('open');
    overlay?.classList.remove('open');
    document.body.style.overflow = '';
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () => {
    if (nav.classList.contains('open')) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  overlay?.addEventListener('click', closeMenu);

  // Close button inside nav
  document.getElementById('mobileNavClose')?.addEventListener('click', closeMenu);

  // Close on window resize to desktop
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 992) {
      closeMenu();
    }
  });

  // Expose close for external use
  window.closeMobileMenu = closeMenu;
}

/* ============================================================
   MOBILE ACCORDION NAV
   ============================================================ */
function initMobileAccordion() {
  document.querySelectorAll('.mobile-nav-link[data-toggle]').forEach(link => {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      const targetId = this.dataset.toggle;
      const submenu = document.getElementById(targetId);
      if (!submenu) return;

      const isOpen = submenu.classList.contains('open');

      // Close all submenus
      document.querySelectorAll('.mobile-nav-submenu.open').forEach(m => m.classList.remove('open'));
      document.querySelectorAll('.mobile-nav-link.sub-open').forEach(l => l.classList.remove('sub-open'));

      if (!isOpen) {
        submenu.classList.add('open');
        this.classList.add('sub-open');
        const icon = this.querySelector('.nav-arrow');
        if (icon) icon.style.transform = 'rotate(90deg)';
      } else {
        const icon = this.querySelector('.nav-arrow');
        if (icon) icon.style.transform = '';
      }
    });
  });
}

/* ============================================================
   SEARCH OVERLAY
   ============================================================ */
function initSearchOverlay() {
  const openBtns = document.querySelectorAll('[data-search-open]');
  const overlay  = document.getElementById('searchOverlay');
  const closeBtn = document.getElementById('searchOverlayClose');
  const input    = document.getElementById('searchOverlayInput');

  if (!overlay) return;

  const openSearch = () => {
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => input?.focus(), 350);
  };

  const closeSearch = () => {
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  };

  openBtns.forEach(btn => btn.addEventListener('click', openSearch));
  closeBtn?.addEventListener('click', closeSearch);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeSearch();
  });

  // Live search
  input?.addEventListener('input', debounce(handleSearchInput, 350));

  function handleSearchInput(e) {
    const query = e.target.value.trim();
    if (query.length < 2) {
      clearSearchResults();
      return;
    }
    renderSearchResults(query);
  }

  function renderSearchResults(query) {
    const resultsBox = document.getElementById('searchResults');
    if (!resultsBox) return;

    // Demo search data
    const demoProducts = [
      { name: 'Sambalpuri Ikat Saree', category: 'Sambalpuri Sarees', price: 3500, href: '../pages/product-details.html' },
      { name: 'Handwoven Cotton Saree', category: 'Cotton Sarees', price: 1800, href: '../pages/product-details.html' },
      { name: 'Silk Tussar Saree', category: 'Silk Sarees', price: 5500, href: '../pages/product-details.html' },
      { name: 'Ethnic Dress Set', category: 'Dress Sets', price: 2200, href: '../pages/product-details.html' },
      { name: 'Handloom Fabric Roll', category: 'Fabrics', price: 850, href: '../pages/product-details.html' },
      { name: 'Pasapali Sambalpuri Saree', category: 'Sambalpuri Sarees', price: 4200, href: '../pages/product-details.html' },
      { name: 'Bomkai Cotton Saree', category: 'Cotton Sarees', price: 2100, href: '../pages/product-details.html' },
    ];

    const filtered = demoProducts.filter(p =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
    );

    if (!filtered.length) {
      resultsBox.innerHTML = `
        <div class="search-no-results">
          <i class="bi bi-search"></i>
          <p>No results for "<strong>${query}</strong>"</p>
        </div>
      `;
      return;
    }

    resultsBox.innerHTML = filtered.map(p => `
      <a href="${p.href}" class="search-result-item">
        <div class="search-result-icon"><i class="bi bi-bag"></i></div>
        <div class="search-result-info">
          <div class="search-result-name">${highlightMatch(p.name, query)}</div>
          <div class="search-result-cat">${p.category}</div>
        </div>
        <div class="search-result-price">${MeherUtils.formatPrice(p.price)}</div>
      </a>
    `).join('');
  }

  function clearSearchResults() {
    const resultsBox = document.getElementById('searchResults');
    if (resultsBox) resultsBox.innerHTML = '';
  }

  function highlightMatch(text, query) {
    const regex = new RegExp(`(${query})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  // Search form submit
  document.getElementById('searchForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = input?.value.trim();
    if (query) {
      window.location.href = `../pages/shop.html?search=${encodeURIComponent(query)}`;
    }
  });
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/* ============================================================
   ACTIVE NAV LINK
   ============================================================ */
function initActiveNavLink() {
  const currentPath = window.location.pathname;

  document.querySelectorAll('.nav-link, .footer-link').forEach(link => {
    const href = link.getAttribute('href');
    if (!href) return;

    // Extract filename
    const linkPath = href.split('/').pop()?.split('?')[0];
    const currentFile = currentPath.split('/').pop()?.split('?')[0];

    if (linkPath && currentFile && linkPath === currentFile) {
      link.classList.add('active');
    }

    // Homepage
    if ((currentFile === '' || currentFile === 'index.html') && (href === '../index.html' || href === '/' || href === 'index.html')) {
      link.classList.add('active');
    }
  });
}
