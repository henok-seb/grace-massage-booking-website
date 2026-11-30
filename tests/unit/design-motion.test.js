import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

test('Phase 2 Design & Motion Tokens in variables.css', () => {
  const varsCss = fs.readFileSync(path.join(rootDir, 'public/assets/css/variables.css'), 'utf-8');
  assert.ok(varsCss.includes('--gradient-blush:'), 'Contains layered blush gradient');
  assert.ok(varsCss.includes('--gradient-hero:'), 'Contains hero background gradient');
  assert.ok(varsCss.includes('--shadow-glass:'), 'Contains glassmorphism shadow token');
  assert.ok(varsCss.includes('--ease-out-smooth:'), 'Contains smooth ease-out motion curve');
  assert.ok(varsCss.includes('--ease-spring:'), 'Contains spring motion curve');
});

test('Phase 2 Glassmorphism and Navbar Polish in layout.css', () => {
  const layoutCss = fs.readFileSync(path.join(rootDir, 'public/assets/css/layout.css'), 'utf-8');
  assert.ok(layoutCss.includes('backdrop-filter: blur('), 'Navbar contains glassmorphism blur');
  assert.ok(layoutCss.includes('navbar.scrolled'), 'Navbar contains scrolled elevation styling');
});

test('Phase 2 Skeleton Loaders and Micro-interactions in components.css', () => {
  const compCss = fs.readFileSync(path.join(rootDir, 'public/assets/css/components.css'), 'utf-8');
  assert.ok(compCss.includes('.skeleton'), 'Contains skeleton base class');
  assert.ok(compCss.includes('@keyframes shimmer'), 'Contains skeleton shimmer keyframes');
  assert.ok(compCss.includes('.skeleton-text'), 'Contains skeleton text loader');
  assert.ok(compCss.includes('.skeleton-card'), 'Contains skeleton card loader');
  assert.ok(compCss.includes('.skeleton-btn'), 'Contains skeleton button loader');
});

test('Phase 2 Hero Entrance and Scroll Reveals in landing.css', () => {
  const landCss = fs.readFileSync(path.join(rootDir, 'public/assets/css/landing.css'), 'utf-8');
  assert.ok(landCss.includes('@keyframes heroEntranceUp'), 'Contains hero staged entrance animation');
  assert.ok(landCss.includes('.hero-ambient-shape'), 'Contains hero ambient floating shapes');
  assert.ok(landCss.includes('.reveal-on-scroll'), 'Contains scroll reveal classes');
  assert.ok(landCss.includes('prefers-reduced-motion: reduce'), 'Respects prefers-reduced-motion');
});

test('Phase 2 Animated Checkmark in booking.css', () => {
  const bookCss = fs.readFileSync(path.join(rootDir, 'public/assets/css/booking.css'), 'utf-8');
  assert.ok(bookCss.includes('.checkmark-circle'), 'Contains checkmark circle styling');
  assert.ok(bookCss.includes('.checkmark-check'), 'Contains checkmark stroke styling');
  assert.ok(bookCss.includes('@keyframes strokeCircle'), 'Contains strokeCircle keyframes');
  assert.ok(bookCss.includes('@keyframes strokeCheck'), 'Contains strokeCheck keyframes');
});

test('Phase 2 View Transitions in base.css and shared.js', () => {
  const baseCss = fs.readFileSync(path.join(rootDir, 'public/assets/css/base.css'), 'utf-8');
  const sharedJs = fs.readFileSync(path.join(rootDir, 'public/assets/js/shared.js'), 'utf-8');
  assert.ok(baseCss.includes('@view-transition'), 'Contains View Transitions CSS rule');
  assert.ok(sharedJs.includes('initViewTransitions'), 'Contains initViewTransitions helper');
});
