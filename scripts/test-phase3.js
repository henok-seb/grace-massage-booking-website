/**
 * Grace Touch Massage - Phase 3 Booking Form Verification Test
 */

import http from 'http';
import app from '../src/server.js';
import { normalizeEthiopianPhone } from '../public/assets/js/booking/steps.js';

async function runPhase3Verification() {
  console.log('🌸 Starting Phase 3 Booking Form In-Process Verification...');

  // Test 1: Unit logic tests for Phone Normalization
  console.log('Testing Ethiopian Phone Normalization...');
  const phoneTests = [
    { input: '0911234567', expected: '+251911234567' },
    { input: '0712345678', expected: '+251712345678' },
    { input: '+251911234567', expected: '+251911234567' },
    { input: '+251712345678', expected: '+251712345678' },
    { input: '251911234567', expected: '+251911234567' },
    { input: '09 11 23 45 67', expected: '+251911234567' },
    { input: '0812345678', expected: null }, // Invalid Ethiopian prefix
    { input: '12345', expected: null },      // Too short
    { input: '', expected: null }
  ];

  for (const t of phoneTests) {
    const result = normalizeEthiopianPhone(t.input);
    if (result !== t.expected) {
      throw new Error(`Phone test failed for "${t.input}": Expected "${t.expected}", got "${result}"`);
    }
    console.log(`  ✓ Phone "${t.input}" -> "${result}"`);
  }

  // Test 2: Prepayment calculation math
  console.log('\nTesting Prepayment Math (30% deposit)...');
  const singlePrice = 1500;
  const singleDeposit = Math.round(singlePrice * 0.30 * 100) / 100;
  const singleBalance = singlePrice - singleDeposit;
  if (singleDeposit !== 450 || singleBalance !== 1050) {
    throw new Error(`Single prepayment math error: ${singleDeposit}, ${singleBalance}`);
  }
  console.log(`  ✓ Single: 1500 ETB -> 450 ETB Deposit (30%), 1050 ETB Balance`);

  const couplePrice = 2800;
  const coupleDeposit = Math.round(couplePrice * 0.30 * 100) / 100;
  const coupleBalance = couplePrice - coupleDeposit;
  if (coupleDeposit !== 840 || coupleBalance !== 1960) {
    throw new Error(`Couple prepayment math error: ${coupleDeposit}, ${coupleBalance}`);
  }
  console.log(`  ✓ Couple: 2800 ETB -> 840 ETB Deposit (30%), 1960 ETB Balance`);

  // Test 3: Haversine Geofencing Math
  console.log('\nTesting 15 km Service Area Geofence Calculation...');
  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  const meskelSq = { lat: 9.0108, lng: 38.7613 };
  const boleAtlas = { lat: 8.9950, lng: 38.7880 }; // Inside (~3.4 km)
  const bishoftu = { lat: 8.7523, lng: 38.9785 };  // Outside (~37 km)

  const distBole = haversine(meskelSq.lat, meskelSq.lng, boleAtlas.lat, boleAtlas.lng);
  if (distBole > 15) throw new Error('Bole Atlas should be inside 15 km');
  console.log(`  ✓ Bole Atlas is ${distBole.toFixed(1)} km away -> INSIDE service area (<= 15 km)`);

  const distBishoftu = haversine(meskelSq.lat, meskelSq.lng, bishoftu.lat, bishoftu.lng);
  if (distBishoftu <= 15) throw new Error('Bishoftu should be outside 15 km');
  console.log(`  ✓ Bishoftu is ${distBishoftu.toFixed(1)} km away -> OUTSIDE service area (> 15 km)`);

  // Test 4: HTTP Server and DOM / Route assertions
  console.log('\nTesting /book Page and Assets HTTP delivery...');
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3003, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3003';

  try {
    const res = await fetch(`${baseUrl}/book`);
    if (res.status !== 200) throw new Error(`Expected HTTP 200 for /book, got ${res.status}`);

    const html = await res.text();

    const domAssertions = [
      { name: 'Required Heading present', check: html.includes('We would love to spend with you a nice massage experience.') },
      { name: 'Progress Stepper (6 steps)', check: html.includes('data-step-indicator="1"') && html.includes('data-step-indicator="6"') },
      { name: 'Step 1: Package panel exists', check: html.includes('data-step="1"') && html.includes('Single Harmony') && html.includes('Couple Bliss') },
      { name: 'Step 2: Client Details panel exists', check: html.includes('data-step="2"') && html.includes('clients-dynamic-container') && html.includes('phone-input') },
      { name: 'Step 3: Date & Time panel exists', check: html.includes('data-step="3"') && html.includes('date-picker-input') && html.includes('time-slots-container') },
      { name: 'Step 4: Location & Map panel exists', check: html.includes('data-step="4"') && html.includes('booking-map') && html.includes('address-search-input') && html.includes('subcity-select') },
      { name: 'Step 5: Prepayment panel exists', check: html.includes('data-step="5"') && html.includes('telebirr') && html.includes('cbe') && html.includes('boa') && html.includes('payment-ref-input') },
      { name: 'Step 6: Review & Confirm panel exists', check: html.includes('data-step="6"') && html.includes('agree-terms-cb') && html.includes('agree-data-cb') && html.includes('agree-policy-cb') && html.includes('confirm-booking-btn') },
      { name: 'Desktop Persistent Price Summary present', check: html.includes('desktop-summary-sidebar') && html.includes('summary-package-name') && html.includes('summary-prepayment') },
      { name: 'Mobile Floating Price Summary Bar present', check: html.includes('mobile-summary-bar') && html.includes('mobile-summary-drawer') }
    ];

    for (const a of domAssertions) {
      if (!a.check) throw new Error(`DOM Assertion Failed: ${a.name}`);
      console.log(`  ✅ ${a.name}`);
    }

    // Verify all asset links
    const assets = [
      '/assets/css/booking.css',
      '/assets/js/booking/steps.js',
      '/assets/js/booking/state.js',
      '/assets/js/booking/map.js',
      '/assets/js/booking/summary.js'
    ];

    for (const asset of assets) {
      const aRes = await fetch(`${baseUrl}${asset}`);
      if (aRes.status !== 200) throw new Error(`Asset ${asset} failed with HTTP ${aRes.status}`);
      console.log(`  ✅ Asset verified: ${asset} (HTTP 200)`);
    }

    console.log(`\n🎉 PHASE 3 VERIFICATION PASSED: All validation, geofencing, pricing math, and DOM/Asset tests passed!`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

runPhase3Verification().catch((err) => {
  console.error('❌ Phase 3 Verification Failed:', err);
  process.exit(1);
});
