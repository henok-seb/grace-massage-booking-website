/**
 * Grace Touch Massage - Phase 1 Verification Test
 */

import http from 'http';
import app from '../src/server.js';
import { config } from '../config/default.js';

async function runPhase1Verification() {
  console.log('🌸 Starting Phase 1 In-Process Verification...');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3001, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3001';

  try {
    const endpoints = [
      { path: '/api/health', expectedStatus: 200, checkBody: (b) => b.includes('"status":"ok"') },
      { path: '/api/config/public', expectedStatus: 200, checkBody: (b) => b.includes('Grace Touch Massage') && b.includes('ETB') },
      { path: '/', expectedStatus: 200, checkBody: (b) => b.includes('Grace Touch Massage') && b.includes('site-header') },
      { path: '/assets/css/variables.css', expectedStatus: 200, checkBody: (b) => b.includes('--pink-500') },
      { path: '/assets/css/components.css', expectedStatus: 200, checkBody: (b) => b.includes('.btn-primary') },
      { path: '/assets/css/layout.css', expectedStatus: 200, checkBody: (b) => b.includes('.top-announcement-bar') },
      { path: '/assets/js/shared.js', expectedStatus: 200, checkBody: (b) => b.includes('initSharedUI') },
      { path: '/assets/js/i18n.js', expectedStatus: 200, checkBody: (b) => b.includes('I18nManager') },
      { path: '/locales/en.json', expectedStatus: 200, checkBody: (b) => b.includes('Relaxation, Delivered to Your Home') },
      { path: '/locales/am.json', expectedStatus: 200, checkBody: (b) => b.includes('ምቾት እና እረፍት') },
      { path: '/assets/images/logo.svg', expectedStatus: 200, checkBody: (b) => b.includes('<svg') },
      { path: '/assets/images/icons/telebirr.svg', expectedStatus: 200, checkBody: (b) => b.includes('<svg') },
      { path: '/assets/images/icons/cbe.svg', expectedStatus: 200, checkBody: (b) => b.includes('<svg') },
      { path: '/assets/images/icons/boa.svg', expectedStatus: 200, checkBody: (b) => b.includes('<svg') },
      { path: '/non-existent-page-test', expectedStatus: 404, checkBody: (b) => b.includes('Page Not Found') }
    ];

    let passed = 0;
    for (const test of endpoints) {
      const res = await fetch(`${baseUrl}${test.path}`);
      const body = await res.text();

      if (res.status !== test.expectedStatus) {
        throw new Error(`FAIL ${test.path}: Expected HTTP ${test.expectedStatus}, got ${res.status}`);
      }

      if (test.checkBody && !test.checkBody(body)) {
        throw new Error(`FAIL ${test.path}: Response body assertion failed.`);
      }

      console.log(`✅ [HTTP ${res.status}] ${test.path}`);
      passed++;
    }

    console.log(`\n🎉 PHASE 1 VERIFICATION PASSED: ${passed}/${endpoints.length} tests successful!`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

runPhase1Verification().catch((err) => {
  console.error('❌ Phase 1 Verification Failed:', err);
  process.exit(1);
});
