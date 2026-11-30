/**
 * Grace Touch Massage - Phase 1 Mobile-First Responsiveness Test Suite
 * Validates viewport configurations, CSS tokens, touch target dimensions,
 * iOS zoom defense, and mobile booking components.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';

const ROOT_DIR = path.resolve(import.meta.dirname, '../../');

describe('Phase 1: Full Mobile-First Responsiveness Verification', () => {
  const htmlFiles = [
    'public/index.html',
    'public/book.html',
    'public/confirmation.html',
    'public/lookup.html',
    'public/terms.html',
    'public/privacy.html',
    'public/404.html',
    'public/500.html',
    'public/admin/index.html',
    'public/admin/login.html'
  ];

  test('All HTML pages include viewport-fit=cover meta tag', () => {
    for (const relPath of htmlFiles) {
      const fullPath = path.join(ROOT_DIR, relPath);
      assert.ok(fs.existsSync(fullPath), `File exists: ${relPath}`);
      const content = fs.readFileSync(fullPath, 'utf8');
      assert.ok(
        content.includes('viewport-fit=cover'),
        `${relPath} must specify viewport-fit=cover in its viewport meta tag`
      );
    }
  });

  test('CSS variables define mobile safe areas, fluid clamp typography, and touch target tokens', () => {
    const varsCss = fs.readFileSync(path.join(ROOT_DIR, 'public/assets/css/variables.css'), 'utf8');
    assert.ok(varsCss.includes('--sat:'), 'Defines safe area top');
    assert.ok(varsCss.includes('--sab:'), 'Defines safe area bottom');
    assert.ok(varsCss.includes('--sal:'), 'Defines safe area left');
    assert.ok(varsCss.includes('--sar:'), 'Defines safe area right');
    assert.ok(varsCss.includes('--touch-target: 44px;'), 'Defines minimum 44px touch target');
    assert.ok(varsCss.includes('--bottom-bar-height: 76px;'), 'Defines bottom bar height token');
    assert.ok(varsCss.includes('clamp('), 'Uses fluid clamp typography for scalable mobile text');
  });

  test('Base CSS enforces overflow containment and iOS 16px auto-zoom prevention', () => {
    const baseCss = fs.readFileSync(path.join(ROOT_DIR, 'public/assets/css/base.css'), 'utf8');
    assert.ok(baseCss.includes('overflow-x: hidden'), 'Prevents horizontal page scroll');
    assert.ok(baseCss.includes('font-size: 16px'), 'Sets input font size to 16px to prevent iOS auto-zoom');
    assert.ok(baseCss.includes('touch-action: manipulation'), 'Enforces manipulation touch-action for instant taps');
  });

  test('Components CSS contains mobile progress indicator, summary banner, and 44px button standards', () => {
    const compCss = fs.readFileSync(path.join(ROOT_DIR, 'public/assets/css/components.css'), 'utf8');
    assert.ok(compCss.includes('.mobile-step-indicator'), 'Contains mobile compact progress indicator');
    assert.ok(compCss.includes('.mobile-step-summary-banner'), 'Contains mobile step summary banner');
    assert.ok(compCss.includes('min-height: 44px'), 'Enforces 44px minimum button height');
    assert.ok(compCss.includes('min-height: 48px'), 'Enforces 48px minimum input touch targets');
  });

  test('Booking CSS contains touch-friendly horizontal date scroller and sticky bottom action bar', () => {
    const bookCss = fs.readFileSync(path.join(ROOT_DIR, 'public/assets/css/booking.css'), 'utf8');
    assert.ok(bookCss.includes('.horizontal-date-scroller'), 'Contains horizontal date scroller');
    assert.ok(bookCss.includes('.date-card'), 'Contains date card style');
    assert.ok(bookCss.includes('.mobile-booking-action-bar'), 'Contains sticky bottom action bar');
    assert.ok(bookCss.includes('.action-bar-buttons'), 'Contains sticky action bar buttons');
    assert.ok(bookCss.includes('.receipt-thumbnail-preview'), 'Contains receipt thumbnail preview styling');
  });

  test('Layout CSS contains mobile navigation drawer, backdrop, and sticky header CTA', () => {
    const layoutCss = fs.readFileSync(path.join(ROOT_DIR, 'public/assets/css/layout.css'), 'utf8');
    assert.ok(layoutCss.includes('.mobile-drawer-backdrop'), 'Contains mobile drawer backdrop overlay');
    assert.ok(layoutCss.includes('.mobile-drawer'), 'Contains slide-in mobile navigation drawer');
    assert.ok(layoutCss.includes('.mobile-header-cta'), 'Contains sticky Book Now header CTA for mobile');
  });

  test('Admin CSS contains responsive table card layout for phones', () => {
    const adminCss = fs.readFileSync(path.join(ROOT_DIR, 'public/assets/css/admin.css'), 'utf8');
    assert.ok(adminCss.includes('data-label'), 'Enforces data-label card pseudo-elements on mobile');
    assert.ok(adminCss.includes('@media (max-width: 768px)'), 'Contains 768px phone breakpoint for admin table');
  });

  test('Booking page HTML contains mobile step indicator and sticky bottom action bar elements', () => {
    const bookHtml = fs.readFileSync(path.join(ROOT_DIR, 'public/book.html'), 'utf8');
    assert.ok(bookHtml.includes('id="mobile-step-indicator"'), 'Contains mobile step indicator element');
    assert.ok(bookHtml.includes('id="mobile-step-summary-banner"'), 'Contains mobile step summary banner');
    assert.ok(bookHtml.includes('id="horizontal-date-scroller"'), 'Contains horizontal date scroller element');
    assert.ok(bookHtml.includes('id="confirm-map-location-btn"'), 'Contains confirm pin location button');
    assert.ok(bookHtml.includes('id="mobile-booking-action-bar"'), 'Contains mobile sticky bottom action bar');
    assert.ok(bookHtml.includes('id="mobile-action-next"'), 'Contains mobile action next button');
  });
});
