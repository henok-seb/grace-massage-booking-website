/**
 * Grace Touch Massage - Phase 5 Cancellation, Refund Engine & Lookup Verification Test
 */

import http from 'http';
import app from '../src/server.js';
import db from '../src/db.js';
import { calculateWorkingHoursElapsed } from '../src/services/workingHours.js';
import { createBooking, generateBookingReference } from '../src/services/bookingService.js';
import { DateTime } from 'luxon';
import config from '../config/default.js';

async function runPhase5Verification() {
  console.log('🌸 Starting Phase 5 Cancellation & Lookup In-Process Verification...');

  // 1. Unit Tests for 8-Working-Hour Engine
  console.log('1. Testing 8-Working-Hour Calculation Engine...');
  const timezone = config.business.timezone;

  // Case 1a: Created 2 working hours ago on same day (e.g. 10:00 to 12:00 on Monday)
  const monday10am = DateTime.fromISO('2026-11-23T10:00:00', { zone: timezone }).toJSDate();
  const monday12pm = DateTime.fromISO('2026-11-23T12:00:00', { zone: timezone }).toJSDate();
  const res1 = calculateWorkingHoursElapsed(monday10am, monday12pm);
  if (!res1.eligibleForRefund || res1.workingHoursElapsed !== 2) {
    throw new Error(`Case 1a failed: expected 2 working hours, got ${res1.workingHoursElapsed}`);
  }
  console.log(`  ✓ Case 1a: Same day (10:00 to 12:00) = ${res1.workingHoursElapsed}h elapsed -> Eligible: ${res1.eligibleForRefund}`);

  // Case 1b: Spanning overnight (17:00 Monday to 09:00 Tuesday = 1h Mon + 1h Tue = 2 working hours)
  const mon5pm = DateTime.fromISO('2026-11-23T17:00:00', { zone: timezone }).toJSDate();
  const tue9am = DateTime.fromISO('2026-11-24T09:00:00', { zone: timezone }).toJSDate();
  const res2 = calculateWorkingHoursElapsed(mon5pm, tue9am);
  if (!res2.eligibleForRefund || res2.workingHoursElapsed !== 2) {
    throw new Error(`Case 1b failed: expected 2 working hours, got ${res2.workingHoursElapsed}`);
  }
  console.log(`  ✓ Case 1b: Overnight (Mon 17:00 to Tue 09:00) = ${res2.workingHoursElapsed}h elapsed -> Eligible: ${res2.eligibleForRefund}`);

  // Case 1c: Spanning Sunday (Sat 17:00 to Mon 09:00 = 1h Sat + 0h Sun + 1h Mon = 2 working hours)
  const sat5pm = DateTime.fromISO('2026-11-28T17:00:00', { zone: timezone }).toJSDate();
  const mon9am = DateTime.fromISO('2026-11-30T09:00:00', { zone: timezone }).toJSDate();
  const res3 = calculateWorkingHoursElapsed(sat5pm, mon9am);
  if (!res3.eligibleForRefund || res3.workingHoursElapsed !== 2) {
    throw new Error(`Case 1c failed: expected 2 working hours, got ${res3.workingHoursElapsed}`);
  }
  console.log(`  ✓ Case 1c: Weekend span (Sat 17:00 to Mon 09:00) = ${res3.workingHoursElapsed}h elapsed -> Eligible: ${res3.eligibleForRefund}`);

  // Case 1d: Exceeded 8 working hours (e.g. Mon 08:00 to Mon 17:00 = 9 working hours)
  const mon8am = DateTime.fromISO('2026-11-23T08:00:00', { zone: timezone }).toJSDate();
  const mon5pmFull = DateTime.fromISO('2026-11-23T17:00:00', { zone: timezone }).toJSDate();
  const res4 = calculateWorkingHoursElapsed(mon8am, mon5pmFull);
  if (res4.eligibleForRefund || res4.workingHoursElapsed !== 9) {
    throw new Error(`Case 1d failed: expected 9 working hours, ineligible, got ${res4.workingHoursElapsed}`);
  }
  console.log(`  ✓ Case 1d: Exceeded window (Mon 08:00 to 17:00) = ${res4.workingHoursElapsed}h elapsed -> Eligible: ${res4.eligibleForRefund} (Blocked)`);

  // 2. Start Test Server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3005, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3005';

  try {
    // 3. Create a test booking to lookup and cancel
    console.log('\n2. Creating Booking for Lookup & Cancellation Integration...');
    const futureDate = DateTime.now().setZone(timezone).plus({ days: 4 }).toFormat('yyyy-MM-dd');
    const uniqueRef = `TB${Date.now().toString().slice(-8)}`;

    const newBooking = createBooking({
      packageType: 'single',
      clients: [{ fullName: 'Tigist Alemu', age: 29 }],
      phone: '+251922334455',
      serviceDate: futureDate,
      serviceTime: '13:00',
      addressFormatted: 'Old Airport, Villa 12',
      latitude: 8.9880,
      longitude: 38.7350,
      subcity: 'Nifas Silk-Lafto',
      landmark: 'Near ICS School',
      paymentMethod: 'telebirr',
      paymentReference: uniqueRef,
      agreedTerms: true,
      consentedData: true,
      confirmedPolicy: true
    });

    const bookingRef = newBooking.reference;
    console.log(`  ✓ Test booking registered: ${bookingRef}`);

    // 4. Test Lookup API (POST /api/bookings/lookup)
    console.log('\n3. Testing /api/bookings/lookup Endpoint...');

    // 4a. Wrong Phone Number
    const wrongPhoneRes = await fetch(`${baseUrl}/api/bookings/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: bookingRef, phone: '0900000000' })
    });
    if (wrongPhoneRes.status !== 404) throw new Error(`Expected 404 for wrong phone, got ${wrongPhoneRes.status}`);
    console.log(`  ✓ Wrong phone number safely rejected with HTTP 404`);

    // 4b. Correct Phone Number (normalized matching)
    const goodLookupRes = await fetch(`${baseUrl}/api/bookings/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: bookingRef, phone: '0922334455' }) // User enters local 09 format
    });
    if (goodLookupRes.status !== 200) throw new Error(`Lookup failed with ${goodLookupRes.status}`);
    const lookupData = await goodLookupRes.json();
    if (lookupData.booking.reference !== bookingRef) throw new Error('Reference mismatch');
    if (!lookupData.booking.cancellationEligibility.eligibleForRefund) throw new Error('Expected new booking to be eligible for cancellation');
    console.log(`  ✓ Lookup successful: Found ${lookupData.booking.packageTitle} for ${lookupData.booking.clients[0].full_name}`);
    console.log(`  ✓ Cancellation eligibility confirmed: ${lookupData.booking.cancellationEligibility.policyMessage}`);

    // 5. Test Cancellation API (POST /api/bookings/cancel)
    console.log('\n4. Testing /api/bookings/cancel Endpoint within Grace Period...');
    const cancelRes = await fetch(`${baseUrl}/api/bookings/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference: bookingRef,
        phone: '0922334455',
        reason: 'Client schedule conflict'
      })
    });

    if (cancelRes.status !== 200) throw new Error(`Cancel failed with ${cancelRes.status}`);
    const cancelData = await cancelRes.json();
    if (cancelData.status !== 'CANCELLED_REFUND_DUE') {
      throw new Error(`Expected CANCELLED_REFUND_DUE, got ${cancelData.status}`);
    }
    console.log(`  ✓ Booking transitioned to: ${cancelData.status}`);
    console.log(`  ✓ Refund message: "${cancelData.message}"`);

    // Verify Audit Trail in DB
    const cancelAudit = db.prepare(`
      SELECT * FROM audit_logs
      WHERE booking_id = (SELECT id FROM bookings WHERE reference = ?)
      ORDER BY id DESC LIMIT 1
    `).get(bookingRef);

    if (cancelAudit.to_status !== 'CANCELLED_REFUND_DUE' || cancelAudit.actor !== 'client') {
      throw new Error('Audit log for client cancellation not properly recorded');
    }
    console.log(`  ✓ Cancellation audit trail verified (Actor: ${cancelAudit.actor}, Action: ${cancelAudit.action})`);

    // 6. Test Double Cancellation Prevention
    console.log('\n5. Testing Duplicate Cancellation Prevention...');
    const dupCancelRes = await fetch(`${baseUrl}/api/bookings/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: bookingRef, phone: '0922334455' })
    });
    if (dupCancelRes.status !== 400) throw new Error(`Expected 400 for duplicate cancellation, got ${dupCancelRes.status}`);
    console.log(`  ✓ Duplicate cancellation rejected with HTTP 400`);

    // 7. Verify Web Pages
    console.log('\n6. Testing Web Page Delivery (/lookup, /terms, /privacy)...');
    const pages = ['/lookup', '/terms', '/privacy'];
    for (const p of pages) {
      const pRes = await fetch(`${baseUrl}${p}`);
      if (pRes.status !== 200) throw new Error(`Page ${p} failed: ${pRes.status}`);
      const pText = await pRes.text();
      if (!pText.includes('Grace Touch Massage')) throw new Error(`Page ${p} missing branding`);
      console.log(`  ✅ Page delivered: ${p} (HTTP 200)`);
    }

    console.log('\n🎉 PHASE 5 VERIFICATION PASSED: 8-working-hour engine, secure lookup, refund flow, audit logging, and legal pages verified successfully!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

runPhase5Verification().catch((err) => {
  console.error('❌ Phase 5 Verification Failed:', err);
  process.exit(1);
});
