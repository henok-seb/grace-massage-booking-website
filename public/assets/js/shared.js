/**
 * Grace Touch Massage - Shared Layout & UI Components
 * Injects consistent Header and Footer into every page and handles navigation
 */

import { i18n } from './i18n.js';

export function initSharedUI() {
  renderHeader();
  renderFooter();
  initMobileMenu();
  initStickyHeader();
  initViewTransitions();
  i18n.init();
  registerServiceWorker();
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').then((reg) => {
        if (reg) reg.update();
      }).catch((err) => {
        // Best-effort PWA registration
      });
    });
  }
}

function renderHeader() {
  const headerContainer = document.getElementById('site-header');
  if (!headerContainer) return;

  const currentPath = window.location.pathname;

  headerContainer.innerHTML = `
    <header class="navbar" id="navbar">
      <div class="top-announcement-bar">
        <div class="container flex items-center justify-between">
          <div class="trust-badge-line">
            <span class="icon">✨</span>
            <span data-i18n="trust.badge">For women and couples · Certified therapists · Private and safe</span>
          </div>
          <div class="top-bar-right flex items-center gap-4">
            <div class="lang-switch flex items-center gap-1" role="group" aria-label="Language Selector">
              <button class="lang-btn ${i18n.currentLang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
              <span class="separator">|</span>
              <button class="lang-btn ${i18n.currentLang === 'am' ? 'active' : ''}" data-lang="am">አማ</button>
            </div>
            <a href="tel:+251911234567" class="header-phone">
              <span class="phone-icon">📞</span> 0911 23 45 67
            </a>
          </div>
        </div>
      </div>

      <nav class="main-nav" aria-label="Main Navigation">
        <div class="container flex items-center justify-between">
          <a href="/" class="brand-logo" aria-label="Grace Touch Massage Home">
            <img src="/assets/images/logo.svg" alt="Grace Touch Massage Logo" width="230" height="46">
          </a>

          <div class="nav-links desktop-nav flex items-center gap-6">
            <a href="/" class="nav-link ${currentPath === '/' ? 'active' : ''}" data-i18n="nav.home">Home</a>
            <a href="/#experience" class="nav-link" data-i18n="nav.services">In-Home Experience</a>
            <a href="/#packages" class="nav-link" data-i18n="nav.packages">Packages</a>
            <a href="/#about" class="nav-link" data-i18n="nav.about">About Owner</a>
            <a href="/#faq" class="nav-link" data-i18n="nav.faq">FAQ</a>
            <a href="/lookup" class="nav-link ${currentPath === '/lookup' ? 'active' : ''}" data-i18n="nav.lookup">My Booking</a>
            <a href="/book" class="btn btn-primary btn-sm nav-cta" data-i18n="nav.bookNow">Book Now</a>
          </div>

          <!-- Mobile Actions (Sticky Book Now + Hamburger) -->
          <div class="mobile-nav-actions">
            <a href="/book" class="btn btn-primary btn-sm mobile-header-cta" data-i18n="nav.bookNow">Book Now</a>
            <button class="mobile-toggle" id="mobile-toggle" aria-label="Toggle navigation menu" aria-expanded="false">
              <span class="hamburger-bar"></span>
              <span class="hamburger-bar"></span>
              <span class="hamburger-bar"></span>
            </button>
          </div>
        </div>
      </nav>

      <!-- Mobile Navigation Backdrop & Slide-in Drawer -->
      <div class="mobile-drawer-backdrop" id="mobile-drawer-backdrop" aria-hidden="true"></div>
      <div class="mobile-drawer" id="mobile-drawer" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Navigation Menu">
        <div class="mobile-drawer-header">
          <img src="/assets/images/logo.svg" alt="Grace Touch Logo" height="34" style="max-width: 160px;">
          <button type="button" class="mobile-drawer-close" id="mobile-drawer-close" aria-label="Close menu">&times;</button>
        </div>
        <div class="mobile-drawer-content">
          <a href="/" class="mobile-link" data-i18n="nav.home">Home <span>&rsaquo;</span></a>
          <a href="/#experience" class="mobile-link" data-i18n="nav.services">In-Home Experience <span>&rsaquo;</span></a>
          <a href="/#packages" class="mobile-link" data-i18n="nav.packages">Packages <span>&rsaquo;</span></a>
          <a href="/#about" class="mobile-link" data-i18n="nav.about">About Helen <span>&rsaquo;</span></a>
          <a href="/#faq" class="mobile-link" data-i18n="nav.faq">FAQ <span>&rsaquo;</span></a>
          <a href="/lookup" class="mobile-link" data-i18n="nav.lookup">My Booking <span>&rsaquo;</span></a>
        </div>
        <div class="mobile-drawer-footer">
          <a href="/book" class="btn btn-primary btn-block" data-i18n="nav.bookNow">Book Now &rarr;</a>
          <div class="flex items-center justify-between" style="padding-top: var(--space-2);">
            <div class="lang-switch flex items-center gap-1" role="group" aria-label="Drawer Language Selector">
              <button class="lang-btn ${i18n.currentLang === 'en' ? 'active' : ''}" data-lang="en">English</button>
              <span class="separator">|</span>
              <button class="lang-btn ${i18n.currentLang === 'am' ? 'active' : ''}" data-lang="am">አማርኛ</button>
            </div>
            <a href="tel:+251911234567" style="font-size: var(--text-xs); font-weight: 700; color: var(--pink-700);">
              📞 0911 23 45 67
            </a>
          </div>
        </div>
      </div>
    </header>
  `;

  // Attach language switcher events
  headerContainer.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const lang = e.currentTarget.getAttribute('data-lang');
      i18n.setLanguage(lang);
    });
  });
}

function renderFooter() {
  const footerContainer = document.getElementById('site-footer');
  if (!footerContainer) return;

  footerContainer.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid grid grid-4">
          <!-- Col 1: Brand & Safety Mission -->
          <div class="footer-col brand-col">
            <img src="/assets/images/logo.svg" alt="Grace Touch Massage" class="footer-logo" width="200" height="40">
            <p class="footer-tagline">
              Premium in-home massage therapy tailored exclusively for women and couples in Addis Ababa, Ethiopia.
            </p>
            <div class="trust-pill">
              <span class="shield-icon">🛡️</span> Exclusively Women & Couples
            </div>
          </div>

          <!-- Col 2: Quick Links -->
          <div class="footer-col">
            <h4 class="footer-title">Quick Links</h4>
            <ul class="footer-links">
              <li><a href="/">Home</a></li>
              <li><a href="/#packages">Our Packages</a></li>
              <li><a href="/#experience">In-Home Experience</a></li>
              <li><a href="/#about">About Helen</a></li>
              <li><a href="/#faq">Frequently Asked Questions</a></li>
              <li><a href="/lookup">Check Booking Status</a></li>
            </ul>
          </div>

          <!-- Col 3: Legal & Policy -->
          <div class="footer-col">
            <h4 class="footer-title">Policies & Trust</h4>
            <ul class="footer-links">
              <li><a href="/terms">Terms of Service</a></li>
              <li><a href="/terms#cancellation">Cancellation & Refund Policy</a></li>
              <li><a href="/privacy">Privacy & Data Handling</a></li>
              <li><a href="/#safety">Therapist Verification</a></li>
              <li><a href="/admin/login" class="admin-link">Staff & Admin Login</a></li>
            </ul>
          </div>

          <!-- Col 4: Contact & Hours -->
          <div class="footer-col contact-col">
            <h4 class="footer-title">Contact & Service</h4>
            <p class="contact-item"><strong>Location:</strong> Addis Ababa, Ethiopia (In-Home Service)</p>
            <p class="contact-item"><strong>Phone:</strong> <a href="tel:+251911234567">0911 23 45 67</a></p>
            <p class="contact-item"><strong>Email:</strong> <a href="mailto:contact@gracetouchmassage.et">contact@gracetouchmassage.et</a></p>
            <p class="contact-item"><strong>Hours:</strong> Mon – Sat: 8:00 AM – 6:00 PM EAT</p>
            
            <div class="social-links flex items-center gap-3">
              <a href="https://t.me/gracetouchmassage" target="_blank" rel="noopener" aria-label="Telegram" class="social-icon">✈️</a>
              <a href="https://instagram.com/gracetouchmassage" target="_blank" rel="noopener" aria-label="Instagram" class="social-icon">📷</a>
              <a href="https://facebook.com/gracetouchmassage" target="_blank" rel="noopener" aria-label="Facebook" class="social-icon">📘</a>
            </div>
          </div>
        </div>

        <div class="footer-bottom flex items-center justify-between">
          <p class="copyright">&copy; ${new Date().getFullYear()} Grace Touch Massage. All rights reserved.</p>
          <p class="currency-tag">Prices in Ethiopian Birr (ETB) · Timezone EAT (UTC+3)</p>
        </div>
      </div>
    </footer>
  `;
}

function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-toggle');
  const drawer = document.getElementById('mobile-drawer');
  const backdrop = document.getElementById('mobile-drawer-backdrop');
  const closeBtn = document.getElementById('mobile-drawer-close');
  if (!toggleBtn || !drawer) return;

  function openDrawer() {
    toggleBtn.setAttribute('aria-expanded', 'true');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    if (backdrop) {
      backdrop.classList.add('open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    toggleBtn.setAttribute('aria-expanded', 'false');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    if (backdrop) {
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';
  }

  toggleBtn.addEventListener('click', () => {
    const isExpanded = toggleBtn.getAttribute('aria-expanded') === 'true';
    if (isExpanded) {
      closeDrawer();
    } else {
      openDrawer();
    }
  });

  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      closeDrawer();
    }
  });

  // Close drawer when clicking a link
  drawer.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeDrawer);
  });
}

function initStickyHeader() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }, { passive: true });
}

// Global Toast Notifications
export function showToast(message, type = 'info', duration = 4000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type} alert alert-${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// Global Modal Handlers
export function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

export function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// View Transitions API helper for smooth page navigation with graceful fallback
export function initViewTransitions() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  if (!document.startViewTransition) return;

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('tel:') || href.startsWith('mailto:') || href.startsWith('javascript:')) {
      return;
    }
    if (link.target === '_blank' || link.hasAttribute('download')) {
      return;
    }

    try {
      const url = new URL(href, window.location.origin);
      if (url.origin === window.location.origin && url.pathname !== window.location.pathname) {
        e.preventDefault();
        document.startViewTransition(() => {
          window.location.href = href;
        });
      }
    } catch {
      // Fall back to standard browser navigation
    }
  });
}

// CSRF Token Helper
export function getCsrfToken() {
  const match = document.cookie.match(/(?:^|;\s*)gt_csrf=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

// Auto-initialize when loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSharedUI);
} else {
  initSharedUI();
}
