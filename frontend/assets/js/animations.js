/**
 * MEHER HANDLOOM — Advanced Animations JavaScript
 * Hero slider, parallax, number counters, section animations
 */

'use strict';

document.addEventListener('DOMContentLoaded', () => {
  initHeroSlider();
  initParallax();
  initHeroTextAnimation();
});

/* ============================================================
   HERO SLIDER
   ============================================================ */
function initHeroSlider() {
  const slides = document.querySelectorAll('.hero-slide');
  const dots   = document.querySelectorAll('.hero-dot');
  if (!slides.length) return;

  let current = 0;
  let timer;
  const DURATION = 3000;

  function goTo(index) {
    slides[current].classList.remove('active');
    dots[current]?.classList.remove('active');

    current = (index + slides.length) % slides.length;

    slides[current].classList.add('active');
    dots[current]?.classList.add('active');
  }

  function next() { goTo(current + 1); }

  function startTimer() {
    clearInterval(timer);
    timer = setInterval(next, DURATION);
  }

  // Dot click
  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      goTo(i);
      startTimer();
    });
  });

  // Touch/swipe support on hero
  const hero = document.querySelector('.hero-section');
  if (hero) {
    let touchStartX = 0;
    hero.addEventListener('touchstart', (e) => { touchStartX = e.touches[0].clientX; }, { passive: true });
    hero.addEventListener('touchend', (e) => {
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        diff > 0 ? goTo(current + 1) : goTo(current - 1);
        startTimer();
      }
    }, { passive: true });
  }

  startTimer();
}

/* ============================================================
   HERO TEXT ANIMATION (re-entrances on slide change)
   ============================================================ */
function initHeroTextAnimation() {
  // The hero content already has CSS animation classes
  // This function can retrigger them on slide change if needed
  const heroContent = document.querySelector('.hero-content');
  if (!heroContent) return;

  // Ensure animations play on initial load
  heroContent.style.opacity = '1';
}

/* ============================================================
   SUBTLE PARALLAX ON HERO
   ============================================================ */
function initParallax() {
  const heroSection = document.querySelector('.hero-section');
  if (!heroSection) return;

  // Only on desktop
  if (window.innerWidth < 768) return;

  window.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const heroHeight = heroSection.offsetHeight;

    if (scrolled < heroHeight) {
      const slides = heroSection.querySelectorAll('.hero-slide img');
      slides.forEach(img => {
        img.style.transform = `translateY(${scrolled * 0.25}px)`;
      });

      const content = heroSection.querySelector('.hero-content');
      if (content) {
        content.style.transform = `translateY(${scrolled * 0.1}px)`;
      }
    }
  }, { passive: true });
}

/* ============================================================
   SECTION DECORATIVE LINES
   ============================================================ */
function initSectionDividers() {
  const dividers = document.querySelectorAll('.section-divider');
  if (!dividers.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('animated');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  dividers.forEach(d => observer.observe(d));
}

document.addEventListener('DOMContentLoaded', initSectionDividers);

/* ============================================================
   PRODUCT CARD HOVER 3D TILT (subtle, desktop only)
   ============================================================ */
function initCardTilt() {
  if (window.innerWidth < 992) return;

  document.querySelectorAll('.product-card, .category-card, .collection-card').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;

      const tiltX = ((y - cy) / cy) * 3;
      const tiltY = -((x - cx) / cx) * 3;

      card.style.transform = `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) translateY(-4px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
      card.style.transition = 'transform 0.4s ease';
    });

    card.addEventListener('mouseenter', () => {
      card.style.transition = 'transform 0.1s ease';
    });
  });
}

document.addEventListener('DOMContentLoaded', initCardTilt);

/* ============================================================
   BRAND STORY SECTION — IMAGE FADE IN ON SCROLL
   ============================================================ */
function initBrandStoryAnimation() {
  const section = document.querySelector('.brand-story-section');
  if (!section) return;

  const img = section.querySelector('.brand-story-img');
  if (!img) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        img.style.opacity = '1';
        img.style.transform = 'scale(1)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  img.style.opacity = '0';
  img.style.transform = 'scale(0.95)';
  img.style.transition = 'opacity 1s ease, transform 1s ease';
  observer.observe(img);
}

document.addEventListener('DOMContentLoaded', initBrandStoryAnimation);

/* ============================================================
   TESTIMONIAL SLIDER
   ============================================================ */
function initTestimonialSlider() {
  const track  = document.getElementById('testimonialTrack');
  const prevBtn = document.getElementById('testimonialPrev');
  const nextBtn = document.getElementById('testimonialNext');

  if (!track) return;

  let currentIndex = 0;
  const cards = track.querySelectorAll('.testimonial-slide');
  const totalCards = cards.length;

  if (totalCards === 0) return;

  function getVisibleCount() {
    if (window.innerWidth >= 992) return 3;
    if (window.innerWidth >= 576) return 2;
    return 1;
  }

  function update() {
    const visible = getVisibleCount();
    const maxIndex = Math.max(0, totalCards - visible);
    currentIndex = Math.min(currentIndex, maxIndex);

    const pct = (100 / visible) * currentIndex;
    track.style.transform = `translateX(-${pct}%)`;
    track.style.transition = 'transform 0.5s cubic-bezier(0.4,0,0.2,1)';

    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex >= maxIndex;
  }

  prevBtn?.addEventListener('click', () => { currentIndex = Math.max(0, currentIndex - 1); update(); });
  nextBtn?.addEventListener('click', () => { currentIndex++; update(); });

  window.addEventListener('resize', MeherUtils.debounce(update, 200));
  update();

  // Auto-scroll
  let autoTimer = setInterval(() => {
    const visible = getVisibleCount();
    const maxIndex = Math.max(0, totalCards - visible);
    if (currentIndex >= maxIndex) {
      currentIndex = 0;
    } else {
      currentIndex++;
    }
    update();
  }, 4000);

  track.closest('[data-testimonials]')?.addEventListener('mouseenter', () => clearInterval(autoTimer));
  track.closest('[data-testimonials]')?.addEventListener('mouseleave', () => {
    autoTimer = setInterval(() => {
      const visible = getVisibleCount();
      const maxIndex = Math.max(0, totalCards - visible);
      currentIndex = currentIndex >= maxIndex ? 0 : currentIndex + 1;
      update();
    }, 4000);
  });
}

document.addEventListener('DOMContentLoaded', initTestimonialSlider);

/* ============================================================
   COLLECTION HOVER TEXT PARALLAX
   ============================================================ */
document.querySelectorAll('.collection-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;

    const body = card.querySelector('.collection-card-body');
    if (body) {
      body.style.transform = `translate(${x * 6}px, ${y * 6}px)`;
    }
  });

  card.addEventListener('mouseleave', () => {
    const body = card.querySelector('.collection-card-body');
    if (body) {
      body.style.transform = '';
      body.style.transition = 'transform 0.4s ease';
    }
  });
});

/* ============================================================
   INSTAGRAM GRID HOVER SEQUENCE
   ============================================================ */
function initInstagramHover() {
  const items = document.querySelectorAll('.instagram-item');
  items.forEach((item, i) => {
    item.style.transitionDelay = `${i * 30}ms`;
  });
}

document.addEventListener('DOMContentLoaded', initInstagramHover);
