/**
 * Grace Touch Massage - Landing Page Interactive Logic
 * FAQ Accordion, Video Playback, Package Sync, and Smooth Scrolling
 */

document.addEventListener('DOMContentLoaded', () => {
  initFaqAccordion();
  initVideoPlayer();
  initAnchorScrolling();
  syncPackagesFromConfig();
  initHeroParallax();
  initScrollReveal();
  initStatCounters();
});

/**
 * FAQ Accordion with WAI-ARIA compliance
 */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach((item) => {
    const button = item.querySelector('.faq-question-btn');
    const panel = item.querySelector('.faq-answer-panel');

    if (!button || !panel) return;

    button.addEventListener('click', () => {
      const isExpanded = button.getAttribute('aria-expanded') === 'true';

      // Optional: Close other open FAQs for a clean accordion
      faqItems.forEach((other) => {
        if (other !== item) {
          other.classList.remove('active');
          const otherBtn = other.querySelector('.faq-question-btn');
          const otherPanel = other.querySelector('.faq-answer-panel');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          if (otherPanel) otherPanel.style.maxHeight = null;
        }
      });

      if (isExpanded) {
        button.setAttribute('aria-expanded', 'false');
        item.classList.remove('active');
        panel.style.maxHeight = null;
      } else {
        button.setAttribute('aria-expanded', 'true');
        item.classList.add('active');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });
}

/**
 * Video Player with lazy loading and play toggle
 */
function initVideoPlayer() {
  const video = document.getElementById('service-video');
  if (!video) return;

  // Ensure controls are accessible
  video.addEventListener('play', () => {
    video.setAttribute('controls', 'true');
  });
}

/**
 * Smooth scrolling for in-page anchors
 */
function initAnchorScrolling() {
  document.querySelectorAll('a[href^="/#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const hash = anchor.getAttribute('href').replace('/', '');
      if (!hash || hash === '#') return;

      const target = document.querySelector(hash);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.pushState(null, '', hash);
      }
    });
  });
}

/**
 * Dynamic Packages Synchronization from /api/config/public
 */
async function syncPackagesFromConfig() {
  try {
    const res = await fetch('/api/config/public');
    if (!res.ok) return;

    const data = await res.json();
    if (!data.packages || !Array.isArray(data.packages)) return;

    data.packages.forEach((pkg) => {
      // Find package card matching ID
      const card = document.querySelector(`[data-package-id="${pkg.id}"]`);
      if (card) {
        const priceEl = card.querySelector('.package-price');
        const durationEl = card.querySelector('.package-duration');
        if (priceEl) priceEl.textContent = Number(pkg.price).toLocaleString();
        if (durationEl) durationEl.textContent = `${pkg.durationMinutes} Minutes`;
      }
    });
  } catch (err) {
    // Non-blocking: Server-rendered HTML defaults remain visible
    console.debug('Dynamic package config sync completed or defaulted.');
  }
}

/**
 * Desktop-only Smooth Parallax (Phase 2 Motion)
 */
function initHeroParallax() {
  const heroVisual = document.querySelector('.hero-visual');
  if (!heroVisual) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        if (window.innerWidth >= 992 && window.scrollY < 800) {
          heroVisual.style.transform = `translate3d(0, ${window.scrollY * 0.08}px, 0)`;
        } else {
          heroVisual.style.transform = '';
        }
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
}

/**
 * IntersectionObserver Scroll Reveal (Phase 2 Motion)
 */
function initScrollReveal() {
  const reveals = document.querySelectorAll('.reveal-on-scroll, .reveal-stagger');
  if (!reveals.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    reveals.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  reveals.forEach((el) => observer.observe(el));
}

/**
 * Animated Trust Stats Counters (Phase 2 Motion)
 */
function initStatCounters() {
  const counterEls = document.querySelectorAll('[data-counter]');
  if (!counterEls.length) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        observer.unobserve(el);

        const target = parseFloat(el.getAttribute('data-counter'));
        const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
        const suffix = el.getAttribute('data-suffix') || '';
        const prefix = el.getAttribute('data-prefix') || '';

        if (prefersReduced || isNaN(target)) {
          el.textContent = `${prefix}${target.toLocaleString()}${suffix}`;
          return;
        }

        const duration = 1200;
        const startTime = performance.now();

        function update(currentTime) {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          // Ease-out expo curve for organic count-up
          const easeOut = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
          const currentVal = (target * easeOut).toFixed(decimals);
          const formatted = decimals > 0 ? currentVal : Number(currentVal).toLocaleString();
          el.textContent = `${prefix}${formatted}${suffix}`;

          if (progress < 1) {
            requestAnimationFrame(update);
          } else {
            const finalFormatted = decimals > 0 ? target.toFixed(decimals) : target.toLocaleString();
            el.textContent = `${prefix}${finalFormatted}${suffix}`;
          }
        }

        requestAnimationFrame(update);
      }
    });
  }, { threshold: 0.25 });

  counterEls.forEach((el) => observer.observe(el));
}
