import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

test('Phase 3: Testimonials configuration integrity (/config/testimonials.json)', () => {
  const filePath = path.join(rootDir, 'config/testimonials.json');
  assert.ok(fs.existsSync(filePath), 'config/testimonials.json must exist');

  const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  assert.ok(content.summary, 'Must contain summary statistics');
  assert.equal(typeof content.summary.averageRating, 'number', 'averageRating must be a number');
  assert.ok(content.summary.averageRating >= 4.5, 'averageRating should be >= 4.5');
  assert.ok(content.summary.totalReviews >= 100, 'totalReviews should be >= 100');
  assert.ok(content.summary.en && content.summary.am, 'Summary must have both en and am localized text');

  assert.ok(Array.isArray(content.testimonials), 'testimonials must be an array');
  assert.ok(content.testimonials.length >= 6 && content.testimonials.length <= 10, 'Must have 6-10 placeholder testimonials');

  content.testimonials.forEach((t, i) => {
    assert.ok(t.id, `Testimonial #${i} must have id`);
    assert.ok(t.rating >= 4 && t.rating <= 5, `Testimonial #${i} rating must be 4 or 5`);
    assert.ok(t.avatar && t.avatar.startsWith('/assets/images/testimonials/'), `Testimonial #${i} must have valid avatar path`);
    assert.ok(t.en && t.en.name && t.en.area && t.en.packageName && t.en.quote, `Testimonial #${i} must have complete English fields`);
    assert.ok(t.am && t.am.name && t.am.area && t.am.packageName && t.am.quote, `Testimonial #${i} must have complete Amharic fields`);

    // Verify avatar file exists on disk
    const avatarDiskPath = path.join(rootDir, 'public', t.avatar);
    assert.ok(fs.existsSync(avatarDiskPath), `Avatar file ${t.avatar} must exist on disk`);
  });
});

test('Phase 3: Testimonial avatar SVGs validity', () => {
  const dir = path.join(rootDir, 'public/assets/images/testimonials');
  assert.ok(fs.existsSync(dir), 'testimonials images directory must exist');

  for (let i = 1; i <= 8; i++) {
    const avatarFile = path.join(dir, `avatar${i}.svg`);
    assert.ok(fs.existsSync(avatarFile), `avatar${i}.svg must exist`);
    const svg = fs.readFileSync(avatarFile, 'utf-8');
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `avatar${i}.svg must be valid SVG markup`);
  }
});

test('Phase 3: Landing page HTML carousel structure', () => {
  const html = fs.readFileSync(path.join(rootDir, 'public/index.html'), 'utf-8');
  assert.ok(html.includes('id="reviews-summary-bar"'), 'Must contain reviews-summary-bar');
  assert.ok(html.includes('id="testimonial-carousel"'), 'Must contain testimonial-carousel');
  assert.ok(html.includes('id="testimonial-track"'), 'Must contain testimonial-track');
  assert.ok(html.includes('id="carousel-dots"'), 'Must contain carousel-dots');
  assert.ok(html.includes('id="slider-prev-btn"'), 'Must contain slider-prev-btn');
  assert.ok(html.includes('id="slider-next-btn"'), 'Must contain slider-next-btn');
  assert.ok(html.includes('id="slider-play-toggle"'), 'Must contain slider-play-toggle');
});

test('Phase 3: Landing CSS carousel styling and accessibility', () => {
  const css = fs.readFileSync(path.join(rootDir, 'public/assets/css/landing.css'), 'utf-8');
  assert.ok(css.includes('.reviews-summary-bar'), 'Must style reviews-summary-bar');
  assert.ok(css.includes('.testimonial-carousel-container'), 'Must style testimonial-carousel-container');
  assert.ok(css.includes('.testimonial-carousel-track'), 'Must style testimonial-carousel-track');
  assert.ok(css.includes('.testimonial-avatar-wrapper'), 'Must style avatar wrapper at top of card');
  assert.ok(css.includes('.testimonial-avatar-img'), 'Must style avatar image with pink frame');
  assert.ok(css.includes('.carousel-dots'), 'Must style pagination dots');
  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Must respect prefers-reduced-motion');
});

test('Phase 3: README client photo written consent policy', () => {
  const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf-8');
  assert.ok(readme.toLowerCase().includes('written consent'), 'README must state that real client photos require written consent');
});
