/**
 * MEHER HANDLOOM — Main JavaScript
 * Initializes all site-wide features and utilities
 */

'use strict';

/* ============================================================
   DOCUMENT READY
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initPageLoader();
  initAnnouncement();
  initScrollReveal();
  initBackToTop();
  initWhatsApp();
  initRippleButtons();
  initLazyImages();
  initSmoothScroll();
  initPageTransition();
});

/* ============================================================
   PAGE LOADER
   ============================================================ */
function initPageLoader() {
  const loader = document.getElementById('pageLoader');
  if (!loader) return;

  window.addEventListener('load', () => {
    setTimeout(() => {
      loader.classList.add('hidden');
      document.body.style.overflow = '';
    }, 800);
  });

  // Fallback: hide loader after 3 seconds even if load doesn't fire
  setTimeout(() => {
    if (loader && !loader.classList.contains('hidden')) {
      loader.classList.add('hidden');
      document.body.style.overflow = '';
    }
  }, 3000);
}

/* ============================================================
   ANNOUNCEMENT BAR
   ============================================================ */
function initAnnouncement() {
  const bar = document.getElementById('announcementBar');
  const closeBtn = document.getElementById('announcementClose');

  if (!bar || !closeBtn) return;

  // Check if dismissed in this session
  if (sessionStorage.getItem('announcementDismissed')) {
    bar.style.display = 'none';
    document.documentElement.style.setProperty('--announcement-height', '0px');
    return;
  }

  closeBtn.addEventListener('click', () => {
    bar.style.height = bar.offsetHeight + 'px';
    bar.style.overflow = 'hidden';
    bar.style.transition = 'height 0.3s ease, opacity 0.3s ease';

    requestAnimationFrame(() => {
      bar.style.height = '0';
      bar.style.opacity = '0';
    });

    setTimeout(() => {
      bar.style.display = 'none';
      document.documentElement.style.setProperty('--announcement-height', '0px');
    }, 300);

    sessionStorage.setItem('announcementDismissed', 'true');
  });
}

/* ============================================================
   SCROLL REVEAL (Intersection Observer)
   ============================================================ */
function initScrollReveal() {
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (!revealEls.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = el.dataset.delay || 0;

        setTimeout(() => {
          el.classList.add('revealed');
        }, parseInt(delay));

        observer.unobserve(el);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px'
  });

  revealEls.forEach(el => observer.observe(el));

  // Staggered children
  document.querySelectorAll('[data-stagger]').forEach(parent => {
    Array.from(parent.children).forEach((child, i) => {
      if (!child.hasAttribute('data-reveal')) {
        child.setAttribute('data-reveal', parent.dataset.stagger || 'fade-up');
      }
    });

    // Observe children
    Array.from(parent.children).forEach(child => {
      observer.observe(child);
    });
  });
}

/* ============================================================
   BACK TO TOP
   ============================================================ */
function initBackToTop() {
  const btn = document.getElementById('backToTop');
  const wa  = document.getElementById('whatsappFloat');
  if (!btn) return;

  const toggleBtn = () => {
    const show = window.scrollY > 400;
    btn.classList.toggle('visible', show);
    wa?.classList.toggle('has-back-to-top', show);
  };

  window.addEventListener('scroll', toggleBtn, { passive: true });
  toggleBtn();

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ============================================================
   WHATSAPP FLOAT
   ============================================================ */
function initWhatsApp() {
  const whatsappBtn = document.getElementById('whatsappFloat');
  if (!whatsappBtn) return;

  whatsappBtn.style.opacity = '1';
  whatsappBtn.style.transform = 'translateY(0)';
}

/* ============================================================
   RIPPLE EFFECT ON BUTTONS
   ============================================================ */
function initRippleButtons() {
  document.querySelectorAll('.btn, .btn-add-to-cart').forEach(btn => {
    btn.addEventListener('click', function(e) {
      const rect = this.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ripple-effect';
      const size = Math.max(rect.width, rect.height);
      ripple.style.cssText = `
        width: ${size}px;
        height: ${size}px;
        left: ${e.clientX - rect.left - size / 2}px;
        top: ${e.clientY - rect.top - size / 2}px;
      `;
      this.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  });
}

/* ============================================================
   LAZY IMAGES
   ============================================================ */
function initLazyImages() {
  const images = document.querySelectorAll('img[data-src]');
  if (!images.length) return;

  const imgObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const img = entry.target;
        img.src = img.dataset.src;
        if (img.dataset.srcset) img.srcset = img.dataset.srcset;
        img.classList.add('img-lazy');
        img.onload = () => img.classList.add('loaded');
        imgObserver.unobserve(img);
      }
    });
  }, { rootMargin: '200px' });

  images.forEach(img => imgObserver.observe(img));
}

/* ============================================================
   SMOOTH SCROLL FOR ANCHOR LINKS
   ============================================================ */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        const headerH = document.querySelector('.site-header')?.offsetHeight || 72;
        const top = target.getBoundingClientRect().top + window.scrollY - headerH - 16;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });
}

/* ============================================================
   PAGE TRANSITION EFFECT
   ============================================================ */
function initPageTransition() {
  // Don't attach transition to links inside forms — it interferes with form UX
  document.querySelectorAll('a:not([href^="#"]):not([href^="mailto"]):not([href^="tel"]):not([target="_blank"]):not(form a)').forEach(link => {
    // Skip links inside any <form> element
    if (link.closest('form')) return;

    link.addEventListener('click', function(e) {
      const href = this.getAttribute('href');
      if (!href || href.startsWith('javascript') || href === '#') return;
      if (this.hostname && this.hostname !== window.location.hostname) return;

      e.preventDefault();
      document.body.style.opacity = '0';
      document.body.style.transition = 'opacity 0.25s ease';

      setTimeout(() => {
        window.location.href = href;
      }, 250);
    });
  });

  // Fade in on load
  document.body.style.opacity = '0';
  window.addEventListener('pageshow', () => {
    document.body.style.transition = 'opacity 0.3s ease';
    document.body.style.opacity = '1';
  });

  // Also handle immediate load
  setTimeout(() => {
    document.body.style.transition = 'opacity 0.3s ease';
    document.body.style.opacity = '1';
  }, 50);
}

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
window.MeherToast = {
  container: null,

  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      this.container.id = 'toastContainer';
      document.body.appendChild(this.container);
    }
  },

  show(title, message = '', type = 'default', duration = 3500) {
    this.init();

    const icons = {
      default: 'bi bi-bag-check',
      success: 'bi bi-check-circle-fill',
      error:   'bi bi-x-circle-fill',
      warning: 'bi bi-exclamation-triangle-fill',
      info:    'bi bi-info-circle-fill',
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <i class="${icons[type] || icons.default} toast-icon"></i>
      <div class="toast-body">
        <div class="toast-title">${title}</div>
        ${message ? `<div class="toast-message">${message}</div>` : ''}
      </div>
      <button class="toast-close" aria-label="Close">
        <i class="bi bi-x"></i>
      </button>
    `;

    this.container.appendChild(toast);

    toast.querySelector('.toast-close').addEventListener('click', () => {
      this._remove(toast);
    });

    setTimeout(() => this._remove(toast), duration);
    return toast;
  },

  _remove(toast) {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  },

  success(title, message) { return this.show(title, message, 'success'); },
  error(title, message)   { return this.show(title, message, 'error'); },
  warning(title, message) { return this.show(title, message, 'warning'); },
  info(title, message)    { return this.show(title, message, 'info'); },
};

/* ============================================================
   UTILITY FUNCTIONS
   ============================================================ */
window.MeherUtils = {
  /**
   * Format price in Indian Rupees
   */
  formatPrice(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  },

  /**
   * Debounce
   */
  debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  /**
   * Throttle
   */
  throttle(fn, limit = 100) {
    let inThrottle;
    return (...args) => {
      if (!inThrottle) {
        fn.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  },

  /**
   * Get item from localStorage (with JSON parse)
   */
  getLocal(key, fallback = null) {
    try {
      const val = localStorage.getItem(key);
      return val ? JSON.parse(val) : fallback;
    } catch {
      return fallback;
    }
  },

  /**
   * Set item in localStorage (with JSON stringify)
   */
  setLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Generate a simple unique ID
   */
  uid() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 7);
  },

  /**
   * Truncate text
   */
  truncate(str, len = 60) {
    return str.length > len ? str.substring(0, len) + '…' : str;
  },

  /**
   * Animate a counter number
   */
  animateCounter(el, target, duration = 1500, prefix = '', suffix = '') {
    const start = 0;
    const startTime = performance.now();

    const update = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const value = Math.floor(eased * target);

      el.textContent = prefix + value.toLocaleString('en-IN') + suffix;

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        el.textContent = prefix + target.toLocaleString('en-IN') + suffix;
      }
    };

    requestAnimationFrame(update);
  },

  /**
   * Render star rating HTML
   */
  renderStars(rating, max = 5) {
    let html = '';
    for (let i = 1; i <= max; i++) {
      if (i <= Math.floor(rating)) {
        html += '<i class="bi bi-star-fill"></i>';
      } else if (i - rating < 1) {
        html += '<i class="bi bi-star-half"></i>';
      } else {
        html += '<i class="bi bi-star"></i>';
      }
    }
    return html;
  },

  /**
   * Future API integration point
   * When backend is ready, replace this with actual fetch calls
   */
  async apiRequest(endpoint, options = {}) {
    // DEMO MODE — Backend not yet integrated
    console.warn(`[Meher Handloom] API call to ${endpoint} — Backend integration pending.`);
    return { success: false, demo: true, message: 'Backend integration pending' };
  },
};

/* ============================================================
   GLOBAL FAQ ACCORDION
   ============================================================ */
document.querySelectorAll('.faq-question').forEach(question => {
  question.addEventListener('click', function() {
    const item = this.closest('.faq-item');
    const isOpen = item.classList.contains('open');

    // Close all
    document.querySelectorAll('.faq-item.open').forEach(openItem => {
      openItem.classList.remove('open');
    });

    // Toggle clicked
    if (!isOpen) {
      item.classList.add('open');
    }
  });
});

/* ============================================================
   GLOBAL PRODUCT TABS
   ============================================================ */
document.querySelectorAll('.product-tab-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    const tabId = this.dataset.tab;
    const container = this.closest('[data-tabs-container]') || document;

    // Deactivate all
    container.querySelectorAll('.product-tab-btn').forEach(b => b.classList.remove('active'));
    container.querySelectorAll('.product-tab-panel').forEach(p => p.classList.remove('active'));

    // Activate clicked
    this.classList.add('active');
    container.querySelector(`#${tabId}`)?.classList.add('active');
  });
});

/* ============================================================
   SECTION TABS (homepage tabs)
   ============================================================ */
document.querySelectorAll('.section-tab-btn').forEach(btn => {
  btn.addEventListener('click', function() {
    const tab = this.dataset.tab;
    const container = this.closest('[data-section-tabs]');
    if (!container) return;

    container.querySelectorAll('.section-tab-btn').forEach(b => b.classList.remove('active'));
    container.querySelectorAll('[data-tab-panel]').forEach(p => {
      p.style.display = 'none';
    });

    this.classList.add('active');
    const panel = container.querySelector(`[data-tab-panel="${tab}"]`);
    if (panel) {
      panel.style.display = '';
      // Trigger reveal for newly visible items
      panel.querySelectorAll('[data-reveal]:not(.revealed)').forEach(el => {
        el.classList.add('revealed');
      });
    }
  });
});

/* ============================================================
   ANIMATE STAT COUNTERS ON SCROLL
   ============================================================ */
function initCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.counter);
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        MeherUtils.animateCounter(el, target, 1800, prefix, suffix);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => observer.observe(c));
}

document.addEventListener('DOMContentLoaded', initCounters);

/* ============================================================
   GLOBAL KEYBOARD ESCAPE CLOSE
   ============================================================ */
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    // Close cart drawer
    document.querySelector('.cart-drawer.open')?.classList.remove('open');
    document.querySelector('.cart-drawer-overlay.open')?.classList.remove('open');

    // Close mobile nav
    document.querySelector('.mobile-nav.open')?.classList.remove('open');
    document.querySelector('.mobile-nav-overlay.open')?.classList.remove('open');
    document.querySelector('.mobile-menu-toggle.open')?.classList.remove('open');
    document.body.style.overflow = '';

    // Close search overlay
    document.querySelector('.search-overlay.open')?.classList.remove('open');

    // Close modals
    document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));

    // Close filter drawer
    document.querySelector('.filter-drawer.open')?.classList.remove('open');
    document.querySelector('.filter-drawer-overlay.open')?.classList.remove('open');
  }
});
