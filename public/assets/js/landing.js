/**
 * Grace Touch Massage - Landing Page Interactive Logic
 * FAQ Accordion, Video Playback, Package Sync, and Smooth Scrolling
 */

import { i18n } from './i18n.js';

document.addEventListener('DOMContentLoaded', () => {
  initFaqAccordion();
  initVideoPlayer();
  initAnchorScrolling();
  syncPackagesFromConfig();
  initHeroParallax();
  initScrollReveal();
  initStatCounters();
  initTestimonialSlider();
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

/**
 * Phase 3: "Client Satisfaction" Interactive Testimonial Slider & Marquee
 * Features:
 * - Loaded from /config/testimonials.json (via /api/testimonials)
 * - Rounded avatar portrait with soft pink frame at TOP of each card
 * - Star rating, quote, author name, Addis neighborhood, and package pill
 * - Smooth auto-advance every 5 seconds (with play/pause toggle & reduced-motion support)
 * - Prev / Next navigation buttons and dynamic pagination dots
 * - Swipe / drag gesture support on mobile & touch devices
 * - WAI-ARIA keyboard navigation (ArrowLeft / ArrowRight)
 * - Live bilingual reactivity (English & Amharic) synced with i18n switcher
 */
async function initTestimonialSlider() {
  const container = document.getElementById('testimonial-carousel');
  const track = document.getElementById('testimonial-track');
  const dotsContainer = document.getElementById('carousel-dots');
  const prevBtn = document.getElementById('slider-prev-btn');
  const nextBtn = document.getElementById('slider-next-btn');
  const playToggle = document.getElementById('slider-play-toggle');
  const toggleIcon = document.getElementById('slider-toggle-icon');
  const toggleLabel = document.getElementById('slider-toggle-label');
  const countText = document.getElementById('reviews-count-text');
  const verifiedPill = document.getElementById('reviews-verified-pill');

  if (!container || !track) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let testimonials = [];
  let summary = null;
  let currentIndex = 0;
  let isPlaying = !prefersReduced;
  let autoTimer = null;
  let isDragging = false;
  let startX = 0;
  let currentTranslate = 0;
  let prevTranslate = 0;

  // Fallback data in case of network issues
  const fallbackData = {
    summary: {
      averageRating: 4.9,
      totalReviews: 142,
      en: { statReviews: '140+ Verified Client Reviews', badge: '100% In-Home Verification' },
      am: { statReviews: '140+ የደንበኛ አስተያየቶች', badge: '100% የቤት ውስጥ አገልግሎት' }
    },
    testimonials: [
      {
        id: 't-1',
        rating: 5,
        avatar: '/assets/images/testimonials/avatar1.svg',
        en: { name: 'Selamawit G.', area: 'Bole Atlas, Addis Ababa', packageName: 'Single Harmony', quote: 'Having a certified therapist come directly to my home after a hectic work week in Addis was the best self-care decision I made. Polite, respectful, and remarkably skilled.' },
        am: { name: 'ሰላማዊት ገ.', area: 'ቦሌ አትላስ፣ አዲስ አበባ', packageName: 'ሲንግል ሃርመኒ (ነጠላ)', quote: 'ከአድካሚ የስራ ሳምንት በኋላ ባለሙያዋ እቤቴ ድረስ መጥታ ያደረገችልኝ ማሳጅ እጅግ በጣም ያረፈ ነው። ጨዋ፣ አክባሪና በሙያዋ የተዋጣላት ናት።' }
      },
      {
        id: 't-2',
        rating: 5,
        avatar: '/assets/images/testimonials/avatar2.svg',
        en: { name: 'Marta & Dawit', area: 'Old Airport, Addis Ababa', packageName: 'Couple Bliss', quote: 'The Couple Bliss session exceeded all our expectations. Everything was brought right to our living room: the table, fresh warm towels, and soothing oils. An oasis of calm at home.' },
        am: { name: 'ማርታ እና ዳዊት', area: 'ኦልድ ኤርፖርት፣ አዲስ አበባ', packageName: 'ከፕል ብሊስ (ለጥንዶች)', quote: 'የጥንዶች ማሳጅ ክፍለ ጊዜያችን ከጠበቅነው በላይ ነበር። ሁሉም ነገር ሳሎናችን ድረስ ተዘጋጅቶ መጣ፤ ሞቅ ያሉ ፎጣዎች እና የሚያረጋጉ ዘይቶች። በቤታችን ውስጥ ፍጹም እረፍት አግኝተናል።' }
      },
      {
        id: 't-3',
        rating: 5,
        avatar: '/assets/images/testimonials/avatar3.svg',
        en: { name: 'Bethlehem T.', area: 'CMC, Addis Ababa', packageName: 'Single Harmony', quote: 'I really appreciate the women-only policy. It gave me total peace of mind. The therapist was punctual, professional, and completely relieved my lower back tension.' },
        am: { name: 'ቤተልሔም ታ.', area: 'ሲኤምሲ (CMC)፣ አዲስ አበባ', packageName: 'ሲንግል ሃርመኒ (ነጠላ)', quote: 'ለሴቶች ብቻ የተወሰነ መሆኑ ሙሉ የአእምሮ ሰላም ሰጥቶኛል። ባለሙያዋ ሰዓት አክባሪ፣ ፕሮፌሽናል እና የወገብ ህመሜን ሙሉ በሙሉ ያስታገሰችልኝ ነበረች።' }
      }
    ]
  };

  try {
    const res = await fetch('/api/testimonials');
    if (res.ok) {
      const data = await res.json();
      testimonials = data.testimonials || fallbackData.testimonials;
      summary = data.summary || fallbackData.summary;
    } else {
      testimonials = fallbackData.testimonials;
      summary = fallbackData.summary;
    }
  } catch {
    testimonials = fallbackData.testimonials;
    summary = fallbackData.summary;
  }

  function getItemsPerPage() {
    const w = window.innerWidth;
    if (w > 1024) return 3;
    if (w > 640) return 2;
    return 1;
  }

  function getMaxIndex() {
    const perPage = getItemsPerPage();
    return Math.max(0, testimonials.length - perPage);
  }

  function renderCards(lang) {
    const effectiveLang = (lang === 'am' || i18n?.currentLang === 'am') ? 'am' : 'en';

    track.innerHTML = testimonials.map((t, idx) => {
      const item = t[effectiveLang] || t.en;
      const stars = '★'.repeat(t.rating) + '☆'.repeat(Math.max(0, 5 - t.rating));

      return `
        <article class="testimonial-card" role="group" aria-roledescription="slide" aria-label="${idx + 1} of ${testimonials.length}" tabindex="0">
          <div>
            <div class="testimonial-card-top">
              <div class="testimonial-avatar-wrapper">
                <img src="${t.avatar}" alt="${item.name}" class="testimonial-avatar-img" width="68" height="68" loading="lazy" />
                <span class="avatar-verified-badge" title="Verified Client">✓</span>
              </div>
              <span class="testimonial-package-pill">${item.packageName}</span>
            </div>
            <div class="testimonial-stars" aria-label="${t.rating} out of 5 stars">${stars}</div>
            <blockquote class="testimonial-quote">
              &ldquo;${item.quote}&rdquo;
            </blockquote>
          </div>
          <div class="testimonial-author">
            <span class="author-name">${item.name}</span>
            <span class="author-location">📍 ${item.area}</span>
          </div>
        </article>
      `;
    }).join('');

    renderDots();
    updateSlidePosition();
  }

  function updateSummary(lang) {
    const effectiveLang = (lang === 'am' || i18n?.currentLang === 'am') ? 'am' : 'en';
    if (!summary) return;

    if (countText && summary[effectiveLang]?.statReviews) {
      countText.textContent = summary[effectiveLang].statReviews;
    }
    if (verifiedPill && summary[effectiveLang]?.badge) {
      verifiedPill.textContent = summary[effectiveLang].badge;
    }
  }

  function renderDots() {
    if (!dotsContainer) return;
    const maxIdx = getMaxIndex();
    const count = maxIdx + 1;

    dotsContainer.innerHTML = Array.from({ length: count }).map((_, i) => `
      <button type="button" class="carousel-dot ${i === currentIndex ? 'active' : ''}" data-index="${i}" aria-label="Go to slide ${i + 1}" role="tab" aria-selected="${i === currentIndex}"></button>
    `).join('');

    dotsContainer.querySelectorAll('.carousel-dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        const idx = parseInt(dot.getAttribute('data-index'), 10);
        goToSlide(idx);
      });
    });
  }

  function updateSlidePosition() {
    const cards = track.querySelectorAll('.testimonial-card');
    if (!cards.length) return;

    const firstCard = cards[0];
    const cardRect = firstCard.getBoundingClientRect();
    const gap = 24; // var(--space-6) = 24px
    const cardWidth = cardRect.width;

    const maxIdx = getMaxIndex();
    if (currentIndex > maxIdx) currentIndex = maxIdx;

    const offset = currentIndex * (cardWidth + gap);
    track.style.transform = `translateX(-${offset}px)`;

    // Update active dot
    if (dotsContainer) {
      const dots = dotsContainer.querySelectorAll('.carousel-dot');
      dots.forEach((dot, idx) => {
        const isActive = idx === currentIndex;
        dot.classList.toggle('active', isActive);
        dot.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
    }
  }

  function goToSlide(index) {
    const maxIdx = getMaxIndex();
    if (index < 0) {
      currentIndex = maxIdx;
    } else if (index > maxIdx) {
      currentIndex = 0;
    } else {
      currentIndex = index;
    }
    updateSlidePosition();
  }

  function nextSlide() {
    goToSlide(currentIndex + 1);
  }

  function prevSlide() {
    goToSlide(currentIndex - 1);
  }

  function startAutoPlay() {
    if (prefersReduced || autoTimer) return;
    autoTimer = setInterval(() => {
      if (isPlaying) nextSlide();
    }, 5000);
  }

  function stopAutoPlay() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  // Prev / Next button listeners
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      prevSlide();
      if (isPlaying) {
        stopAutoPlay();
        startAutoPlay();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      nextSlide();
      if (isPlaying) {
        stopAutoPlay();
        startAutoPlay();
      }
    });
  }

  // Play / Pause toggle listener
  if (playToggle) {
    playToggle.addEventListener('click', () => {
      isPlaying = !isPlaying;
      if (toggleIcon) toggleIcon.textContent = isPlaying ? '⏸' : '▶';
      if (toggleLabel) toggleLabel.textContent = isPlaying ? 'Pause' : 'Play';
      playToggle.setAttribute('aria-label', isPlaying ? 'Pause auto-advance' : 'Resume auto-advance');
      if (isPlaying) {
        startAutoPlay();
      } else {
        stopAutoPlay();
      }
    });
  }

  // Hover pauses auto-play
  container.addEventListener('mouseenter', () => {
    if (isPlaying) stopAutoPlay();
  });
  container.addEventListener('mouseleave', () => {
    if (isPlaying && !prefersReduced) startAutoPlay();
  });

  // Keyboard accessibility
  container.setAttribute('tabindex', '0');
  container.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextSlide();
    }
  });

  // Touch Swipe & Drag Handling
  container.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    isDragging = true;
    if (isPlaying) stopAutoPlay();
  }, { passive: true });

  container.addEventListener('touchend', (e) => {
    if (!isDragging) return;
    isDragging = false;
    const endX = e.changedTouches[0].clientX;
    const diff = startX - endX;

    if (diff > 45) {
      nextSlide();
    } else if (diff < -45) {
      prevSlide();
    }
    if (isPlaying && !prefersReduced) startAutoPlay();
  }, { passive: true });

  // Window resize handler
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      renderDots();
      updateSlidePosition();
    }, 150);
  });

  // Subscribe to i18n language change events
  if (i18n && typeof i18n.onLanguageChange === 'function') {
    i18n.onLanguageChange((lang) => {
      renderCards(lang);
      updateSummary(lang);
    });
  }

  // Initial render
  renderCards(i18n?.currentLang || 'en');
  updateSummary(i18n?.currentLang || 'en');

  if (isPlaying && !prefersReduced) {
    startAutoPlay();
  }
}
