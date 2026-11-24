/**
 * Grace Touch Massage - Landing Page Interactive Logic
 * FAQ Accordion, Video Playback, Package Sync, and Smooth Scrolling
 */

document.addEventListener('DOMContentLoaded', () => {
  initFaqAccordion();
  initVideoPlayer();
  initAnchorScrolling();
  syncPackagesFromConfig();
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
