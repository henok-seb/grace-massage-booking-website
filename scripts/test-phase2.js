/**
 * Grace Touch Massage - Phase 2 Landing Page Verification Test
 */

import http from 'http';
import app from '../src/server.js';

async function runPhase2Verification() {
  console.log('🌸 Starting Phase 2 Landing Page In-Process Verification...');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3002, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3002';

  try {
    const res = await fetch(`${baseUrl}/`);
    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200 for /, got ${res.status}`);
    }

    const html = await res.text();

    const assertions = [
      // Section 1: Hero
      { name: '1. Hero Section exists', check: html.includes('id="hero"') && html.includes('Relaxation, Delivered to') },
      { name: 'Hero Women & Couples policy pill', check: html.includes('Exclusively for Women &amp; Couples') || html.includes('Exclusively for Women & Couples') },
      { name: 'Hero CTA navigates to /book', check: html.includes('href="/book"') },

      // Section 2: About the Owner
      { name: '2. About the Owner Section exists', check: html.includes('id="about"') && html.includes('Meet Helen Tadesse') },
      { name: 'Owner portrait placeholder', check: html.includes('src="/assets/images/owner.jpg"') },
      { name: 'Owner story & credentials', check: html.includes('CIDESCO') && html.includes('1,200') },
      { name: 'Owner Women & Couples Only statement', check: html.includes('Why We Exclusively Serve Women &amp; Couples') || html.includes('Why We Exclusively Serve Women & Couples') },

      // Section 3: In-Home Experience
      { name: '3. In-Home Experience Section exists', check: html.includes('id="experience"') },
      { name: 'Video element with poster & controls', check: html.includes('<video') && html.includes('controls') && html.includes('poster="/assets/images/video-poster.jpg"') },
      { name: 'Video source placeholder', check: html.includes('src="/assets/video/service.mp4"') },
      { name: '4-step How It Works', check: html.includes('Book Online') && html.includes('Confirm Prepayment') && html.includes('We Arrive at Home') && html.includes('Unwind &amp; Relax') },

      // Section 4: Packages
      { name: '4. Packages Preview Section exists', check: html.includes('id="packages"') },
      { name: 'Single Harmony package (1,500 ETB)', check: html.includes('Single Harmony') && html.includes('1,500') && html.includes('/book?package=single') },
      { name: 'Couple Bliss package (2,800 ETB)', check: html.includes('Couple Bliss') && html.includes('2,800') && html.includes('/book?package=couple') },

      // Section 5: Client Satisfaction
      { name: '5. Client Satisfaction Section exists', check: html.includes('id="reviews"') },
      { name: 'Trust statistics banner', check: html.includes('1,200+') && html.includes('4.9 / 5') && html.includes('100%') },
      { name: 'Testimonial cards with star ratings', check: html.includes('★★★★★') && html.includes('Selamawit G.') && html.includes('Marta &amp; Dawit') },

      // Section 6: Safety & Privacy
      { name: '6. Safety and Privacy Section exists', check: html.includes('id="safety"') && html.includes('Uncompromising Safety &amp; Discretion') },

      // Section 7: FAQ Accordion
      { name: '7. FAQ Section exists', check: html.includes('id="faq"') },
      { name: 'FAQ Accordion questions', check: html.includes('Why is Grace Touch Massage exclusively for women and couples?') && html.includes('8 working business hours') },

      // Section 8: Final CTA
      { name: '8. Final CTA Section exists', check: html.includes('id="book-cta"') && html.includes('Book Your Appointment Now') },

      // Section 9: Footer & Global Scripts
      { name: '9. Shared Footer container exists', check: html.includes('id="site-footer"') },
      { name: 'SEO OpenGraph tags present', check: html.includes('og:title') && html.includes('og:description') },
      { name: 'Schema.org JSON-LD structured data present', check: html.includes('@type": "HealthAndBeautyBusiness"') && html.includes('Addis Ababa') },

      // Assets
      { name: 'landing.css stylesheet linked', check: html.includes('/assets/css/landing.css') },
      { name: 'landing.js script loaded', check: html.includes('/assets/js/landing.js') }
    ];

    let passedCount = 0;
    for (const item of assertions) {
      if (!item.check) {
        throw new Error(`Assertion failed: ${item.name}`);
      }
      console.log(`✅ ${item.name}`);
      passedCount++;
    }

    // Verify static assets for landing page
    const assetChecks = [
      '/assets/css/landing.css',
      '/assets/js/landing.js',
      '/assets/images/owner.jpg',
      '/assets/images/video-poster.jpg',
      '/assets/video/service.mp4'
    ];

    for (const assetPath of assetChecks) {
      const aRes = await fetch(`${baseUrl}${assetPath}`);
      if (aRes.status !== 200) {
        throw new Error(`Asset ${assetPath} returned status ${aRes.status}`);
      }
      console.log(`✅ Asset verified: ${assetPath} (HTTP 200)`);
    }

    console.log(`\n🎉 PHASE 2 VERIFICATION PASSED: All ${passedCount} assertions and all assets verified successfully!`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

runPhase2Verification().catch((err) => {
  console.error('❌ Phase 2 Verification Failed:', err);
  process.exit(1);
});
