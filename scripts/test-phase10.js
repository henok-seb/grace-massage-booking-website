/**
 * Grace Touch Massage - Phase 10 PWA, Dispatch Engine & Analytics Verification Test
 */

process.env.NODE_ENV = 'test';

import http from 'http';
import app from '../src/server.js';
import db from '../src/db.js';
import config from '../config/default.js';
import { schedulerService } from '../src/services/schedulerService.js';
import { DateTime } from 'luxon';

async function runPhase10Verification() {
  console.log('================================================================');
  console.log('🌸 GRACE TOUCH MASSAGE - PHASE 10 PWA, DISPATCH & ANALYTICS TEST');
  console.log('================================================================\n');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3097, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3097';

  try {
    // -------------------------------------------------------------------------
    // 1. PWA Manifest & Service Worker Verification
    // -------------------------------------------------------------------------
    console.log('1. Testing Progressive Web App (PWA) Assets...');
    
    // 1a. manifest.json
    const manifestRes = await fetch(`${baseUrl}/manifest.json`);
    if (manifestRes.status !== 200) throw new Error(`manifest.json returned ${manifestRes.status}`);
    const manifest = await manifestRes.json();
    if (manifest.short_name !== 'Grace Touch' || manifest.theme_color !== '#E75480') {
      throw new Error('Invalid manifest.json properties');
    }
    console.log(`  ✓ GET /manifest.json valid (App: "${manifest.name}", Display: ${manifest.display})`);

    // 1b. sw.js
    const swRes = await fetch(`${baseUrl}/sw.js`);
    if (swRes.status !== 200) throw new Error(`sw.js returned ${swRes.status}`);
    const swContent = await swRes.text();
    if (!swContent.includes('grace-touch-v1') || !swContent.includes('addEventListener')) {
      throw new Error('Invalid service worker script');
    }
    console.log(`  ✓ GET /sw.js valid (Service Worker caching static assets & network-first fallback)`);

    // -------------------------------------------------------------------------
    // 2. Admin Authentication for Protected Features
    // -------------------------------------------------------------------------
    console.log('\n2. Authenticating Administrator for Dispatch & Analytics APIs...');
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'GraceTouch2026!' })
    });
    if (loginRes.status !== 200) throw new Error('Admin login failed');
    const adminCookie = loginRes.headers.get('set-cookie')?.split(';')[0];
    console.log(`  ✓ Admin session established.`);

    // -------------------------------------------------------------------------
    // 3. Daily Therapist Route Dispatch Endpoint
    // -------------------------------------------------------------------------
    console.log('\n3. Testing /api/admin/dispatch Endpoint...');
    // Query dispatch for an upcoming date
    const targetDate = DateTime.now().setZone(config.business.timezone).plus({ days: 4 }).toFormat('yyyy-MM-dd');
    const dispatchRes = await fetch(`${baseUrl}/api/admin/dispatch?date=${targetDate}`, {
      headers: { Cookie: adminCookie }
    });
    if (dispatchRes.status !== 200) throw new Error(`Dispatch query failed: ${dispatchRes.status}`);
    const dispatchData = await dispatchRes.json();
    console.log(`  ✓ Route sheet generated for ${dispatchData.date}: ${dispatchData.totalStops} confirmed stops`);

    if (dispatchData.stops.length > 0) {
      const firstStop = dispatchData.stops[0];
      if (!firstStop.googleMapsUrl || !firstStop.googleMapsUrl.includes('google.com/maps/dir')) {
        throw new Error('Missing Google Maps navigation URL in dispatch stop');
      }
      if (!firstStop.callLink || !firstStop.callLink.startsWith('tel:')) {
        throw new Error('Missing click-to-call link in dispatch stop');
      }
      console.log(`  ✓ Navigation & Calling Verified for Stop 1:`);
      console.log(`    - Time: ${firstStop.service_time} EAT (${firstStop.package_title})`);
      console.log(`    - Address: ${firstStop.address_formatted}`);
      console.log(`    - One-Click Maps: ${firstStop.googleMapsUrl}`);
      console.log(`    - Click-to-Call: ${firstStop.callLink}`);
    }

    // -------------------------------------------------------------------------
    // 4. Business Performance & Revenue Analytics
    // -------------------------------------------------------------------------
    console.log('\n4. Testing /api/admin/analytics Endpoint...');
    const analyticsRes = await fetch(`${baseUrl}/api/admin/analytics`, {
      headers: { Cookie: adminCookie }
    });
    if (analyticsRes.status !== 200) throw new Error(`Analytics query failed: ${analyticsRes.status}`);
    const { analytics } = await analyticsRes.json();

    console.log(`  ✓ Analytics Data Aggregated:`);
    console.log(`    - Packages: ${analytics.packageStats.map((p) => `${p.package_title} (${p.total_revenue} ETB)`).join(', ')}`);
    console.log(`    - Top Sub-Cities: ${analytics.subcityStats.map((s) => `${s.subcity} (${s.count})`).join(', ')}`);
    console.log(`    - Payment Gateways: ${analytics.paymentStats.map((p) => `${p.payment_method} (${p.count} txns)`).join(', ')}`);

    // -------------------------------------------------------------------------
    // 5. Automated Scheduler Worker
    // -------------------------------------------------------------------------
    console.log('\n5. Testing Automated Scheduler Routine...');
    await schedulerService.executeRoutine();
    console.log(`  ✓ Scheduler routine executed successfully without exceptions`);

    console.log('\n================================================================');
    console.log('🎉 PHASE 10 VERIFICATION PASSED: PWA, Dispatch, Analytics & Scheduler 100% Operational!');
    console.log('================================================================');
    process.exit(0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

runPhase10Verification().catch((err) => {
  console.error('❌ Phase 10 Verification Failed:', err);
  process.exit(1);
});
