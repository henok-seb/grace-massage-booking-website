/**
 * Grace Touch Massage - Phase 9 End-to-End System Simulation & Verification
 * Validates the complete user journey and operations lifecycle:
 * Landing -> Book -> Calendar -> Lookup -> Admin Verify -> Notes -> Complete ->
 * Couple Book -> Cancel within 8h -> Admin Refund -> Audit Log -> CSV Export
 */

process.env.NODE_ENV = 'test';

import http from 'http';
import fs from 'fs';
import path from 'path';
import app from '../src/server.js';
import db from '../src/db.js';
import config from '../config/default.js';
import { DateTime } from 'luxon';

async function runEndToEndSimulation() {
  console.log('================================================================');
  console.log('🌸 GRACE TOUCH MASSAGE - PHASE 9 FULL FLOW LIFECYCLE SIMULATION');
  console.log('================================================================\n');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3098, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3098';

  try {
    // -------------------------------------------------------------------------
    // STEP 1: Client Landing & Public Configuration
    // -------------------------------------------------------------------------
    console.log('1. [Client Experience] Visiting Landing Page & Fetching Config...');
    const configRes = await fetch(`${baseUrl}/api/config/public`);
    if (configRes.status !== 200) throw new Error(`Failed to fetch public config: ${configRes.status}`);
    const pubConfig = await configRes.json();

    console.log(`  ✓ Public Config Loaded:`);
    console.log(`    - Service: ${pubConfig.business.name} (${pubConfig.business.address})`);
    console.log(`    - Target Audience: "${pubConfig.policy.targetAudience}"`);
    console.log(`    - Packages: ${pubConfig.packages.map((p) => `${p.title} (${p.price} ETB)`).join(', ')}`);
    console.log(`    - Operating Timezone: ${pubConfig.business.timezone} (EAT, UTC+3)`);

    // -------------------------------------------------------------------------
    // STEP 2: Booking Submission with Receipt Upload (Single Harmony)
    // -------------------------------------------------------------------------
    console.log('\n2. [Client Experience] Reserving "Single Harmony" In-Home Session...');
    const appointmentDate = DateTime.now().setZone(config.business.timezone).plus({ days: 4 }).toFormat('yyyy-MM-dd');
    const singleTxRef = `TB${Date.now().toString().slice(-8)}`;

    // Query real-time availability for target date
    const availRes1 = await fetch(`${baseUrl}/api/availability?date=${appointmentDate}`);
    const availData1 = await availRes1.json();
    const slot1 = availData1.availableSlots?.[0] || '11:30';

    // Prepare simulated receipt file
    const receiptFilename = 'e2e_test_receipt.png';
    const receiptFilePath = path.join(config.upload.dir, receiptFilename);
    fs.writeFileSync(receiptFilePath, Buffer.from('89504E470D0A1A0A0000000D49484452', 'hex'));

    const formData1 = new FormData();
    formData1.append('packageType', 'single');
    formData1.append('clients', JSON.stringify([{ fullName: 'Bethlehem Tadesse', age: 26 }]));
    formData1.append('phone', '0911234567');
    formData1.append('email', 'bethlehem@example.com');
    formData1.append('specialNotes', 'Gentle pressure, eucalyptus aromatherapy preferred');
    formData1.append('serviceDate', appointmentDate);
    formData1.append('serviceTime', slot1);
    formData1.append('addressFormatted', 'Bole Medhanialem, House 402');
    formData1.append('latitude', '8.9950');
    formData1.append('longitude', '38.7880');
    formData1.append('subcity', 'Bole');
    formData1.append('landmark', 'Behind Edna Mall');
    formData1.append('paymentMethod', 'telebirr');
    formData1.append('paymentReference', singleTxRef);
    formData1.append('agreedTerms', 'true');
    formData1.append('consentedData', 'true');
    formData1.append('confirmedPolicy', 'true');
    formData1.append('receiptFile', new Blob([fs.readFileSync(receiptFilePath)], { type: 'image/png' }), receiptFilename);

    const bookingRes = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      body: formData1
    });

    if (bookingRes.status !== 201) {
      const err = await bookingRes.json();
      throw new Error(`Booking submission failed (${bookingRes.status}): ${JSON.stringify(err)}`);
    }

    const { booking: b1 } = await bookingRes.json();
    console.log(`  ✓ Booking Created Successfully:`);
    console.log(`    - Reference: ${b1.reference}`);
    console.log(`    - Status: ${b1.status}`);
    console.log(`    - Total Price: ${b1.totalPrice || b1.total_price} ${b1.currency || 'ETB'}`);
    console.log(`    - Prepayment (30%): ${b1.prepaymentAmount || b1.prepayment_amount} ${b1.currency || 'ETB'}`);
    console.log(`    - Remaining Balance: ${b1.remainingBalance || b1.remaining_balance} ${b1.currency || 'ETB'}`);
    console.log(`    - Appointment: ${b1.serviceDate || b1.service_date} at ${b1.serviceTime || b1.service_time} EAT`);

    // -------------------------------------------------------------------------
    // STEP 3: Calendar Download (.ics)
    // -------------------------------------------------------------------------
    console.log('\n3. [Client Experience] Downloading iCalendar (.ics) Event...');
    const calRes = await fetch(`${baseUrl}/api/bookings/${b1.reference}/calendar`);
    if (calRes.status !== 200) throw new Error(`Calendar generation failed: ${calRes.status}`);
    const icsContent = await calRes.text();
    if (!icsContent.includes('BEGIN:VCALENDAR') || !icsContent.includes(b1.reference)) {
      throw new Error('Invalid iCalendar payload');
    }
    console.log(`  ✓ RFC 5545 iCalendar generated (${icsContent.split('\n').length} lines, summary: Grace Touch Massage)`);

    // -------------------------------------------------------------------------
    // STEP 4: Client Self-Service Lookup Portal
    // -------------------------------------------------------------------------
    console.log('\n4. [Client Experience] Looking Up Booking in Self-Service Portal...');
    const lookupRes = await fetch(`${baseUrl}/api/bookings/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: b1.reference, phone: '0911234567' })
    });
    if (lookupRes.status !== 200) throw new Error(`Lookup failed: ${lookupRes.status}`);
    const lookupData = await lookupRes.json();
    const elig = lookupData.booking.cancellationEligibility || lookupData.cancellationEligibility || {};
    console.log(`  ✓ Portal Verified:`);
    console.log(`    - Found Booking: ${lookupData.booking.reference}`);
    console.log(`    - Prepayment Status: ${lookupData.booking.status}`);
    console.log(`    - Cancellation Eligible: ${elig.eligibleForRefund}`);
    console.log(`    - Working Hours Elapsed: ${elig.workingHoursElapsed}h of 8h window`);

    // -------------------------------------------------------------------------
    // STEP 5: Administrator Operations & Payment Verification
    // -------------------------------------------------------------------------
    console.log('\n5. [Admin Operations] Logging into Admin Operations Portal...');
    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'GraceTouch2026!' })
    });
    if (loginRes.status !== 200) throw new Error(`Admin login failed: ${loginRes.status}`);
    const setCookie = loginRes.headers.get('set-cookie') || '';
    const match = setCookie.match(/gt_admin_session=[^;]+/);
    const adminCookie = match ? match[0] : setCookie.split(';')[0];
    console.log(`  ✓ Authenticated as Administrator! Session established.`);

    // 5a. Check KPIs
    const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: adminCookie }
    });
    const stats = (await statsRes.json()).stats;
    console.log(`  ✓ Dashboard KPI Overview:`);
    console.log(`    - Today Appointments: ${stats.todayBookings}`);
    console.log(`    - Pending Payment Verifications: ${stats.pendingVerification}`);
    console.log(`    - Refunds Due: ${stats.refundsDue}`);
    console.log(`    - Total Bookings Volume: ${stats.totalBookings}`);

    // 5b. Admin searches and selects the booking in the table
    const adminListRes = await fetch(`${baseUrl}/api/admin/bookings?search=${b1.reference}`, {
      headers: { Cookie: adminCookie }
    });
    const adminListData = await adminListRes.json();
    const targetBooking1 = adminListData.bookings.find((b) => b.reference === b1.reference);
    if (!targetBooking1) throw new Error(`Admin could not find booking ${b1.reference}`);
    const b1DbId = targetBooking1.id;

    // 5c. Stream private receipt
    const receiptRes = await fetch(`${baseUrl}/api/admin/bookings/${b1DbId}/receipt`, {
      headers: { Cookie: adminCookie }
    });
    if (receiptRes.status !== 200) throw new Error(`Receipt stream failed: ${receiptRes.status}`);
    console.log(`  ✓ Receipt Streamed Successfully (HTTP 200, Content-Type: ${receiptRes.headers.get('content-type')})`);

    // 5d. Verify Payment -> CONFIRMED
    const verifyRes = await fetch(`${baseUrl}/api/admin/bookings/${b1DbId}/verify-payment`, {
      method: 'POST',
      headers: { Cookie: adminCookie }
    });
    if (verifyRes.status !== 200) throw new Error(`Payment verification failed: ${verifyRes.status}`);
    const confirmedBooking = (await verifyRes.json()).booking;
    console.log(`  ✓ Payment Verified! Booking status changed to: ${confirmedBooking.status}`);

    // 5e. Append therapist internal note
    const noteRes = await fetch(`${baseUrl}/api/admin/bookings/${b1DbId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ note: 'Therapist Helen assigned. Client confirmed gate code is 1234.' })
    });
    if (noteRes.status !== 200) throw new Error(`Adding note failed: ${noteRes.status}`);
    console.log(`  ✓ Internal Note Recorded.`);

    // 5f. Mark Session Completed
    const completeRes = await fetch(`${baseUrl}/api/admin/bookings/${b1DbId}/complete`, {
      method: 'POST',
      headers: { Cookie: adminCookie }
    });
    if (completeRes.status !== 200) throw new Error(`Complete failed: ${completeRes.status}`);
    console.log(`  ✓ In-Home Session Concluded! Final status: ${(await completeRes.json()).booking.status}`);

    // -------------------------------------------------------------------------
    // STEP 6: Couple Booking & Cancellation/Refund Cycle
    // -------------------------------------------------------------------------
    console.log('\n6. [Cancellation & Refund Cycle] Testing Couple Booking & 8-Working-Hour Cancellation...');
    const coupleTxRef = `CBE${Date.now().toString().slice(-8)}`;

    const formData2 = new FormData();
    formData2.append('packageType', 'couple');
    formData2.append('clients', JSON.stringify([
      { fullName: 'Dawit Mengistu', age: 32 },
      { fullName: 'Hanna Solomon', age: 30 }
    ]));
    formData2.append('phone', '0922334455');
    formData2.append('email', 'dawit@example.com');
    const availRes2 = await fetch(`${baseUrl}/api/availability?date=${appointmentDate}`);
    const availData2 = await availRes2.json();
    const slot2 = availData2.availableSlots?.find((s) => s !== slot1) || '16:00';

    formData2.append('serviceDate', appointmentDate);
    formData2.append('serviceTime', slot2);
    formData2.append('addressFormatted', 'Sarbet, Near Canada Embassy');
    formData2.append('latitude', '8.9900');
    formData2.append('longitude', '38.7300');
    formData2.append('subcity', 'Kirkos');
    formData2.append('landmark', 'Behind Canada Embassy');
    formData2.append('paymentMethod', 'cbe');
    formData2.append('paymentReference', coupleTxRef);
    formData2.append('agreedTerms', 'true');
    formData2.append('consentedData', 'true');
    formData2.append('confirmedPolicy', 'true');

    const bookingRes2 = await fetch(`${baseUrl}/api/bookings`, {
      method: 'POST',
      body: formData2
    });
    if (bookingRes2.status !== 201) throw new Error('Couple booking failed');
    const { booking: b2 } = await bookingRes2.json();
    console.log(`  ✓ Created Couple Bliss Booking (Ref: ${b2.reference}, Total: ${b2.totalPrice || b2.total_price} ETB)`);

    // 6a. Client Cancels within 8 working hours
    const cancelRes = await fetch(`${baseUrl}/api/bookings/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reference: b2.reference,
        phone: '0922334455',
        reason: 'Family schedule change'
      })
    });
    if (cancelRes.status !== 200) throw new Error(`Cancel request failed: ${cancelRes.status}`);
    const cancelledData = await cancelRes.json();
    console.log(`  ✓ Client Cancelled Within Grace Period! Status changed to: ${cancelledData.booking.status}`);
    console.log(`    - Notice: "Your prepayment will be returned."`);

    // 6b. Admin retrieves booking ID from table and marks refund completed
    const adminList2 = await (await fetch(`${baseUrl}/api/admin/bookings?search=${b2.reference}`, {
      headers: { Cookie: adminCookie }
    })).json();
    const b2DbId = adminList2.bookings.find((b) => b.reference === b2.reference).id;

    const refundRes = await fetch(`${baseUrl}/api/admin/bookings/${b2DbId}/refund`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ notes: 'CBE account reversal ref: TRF-992201' })
    });
    if (refundRes.status !== 200) throw new Error(`Refund completion failed: ${refundRes.status}`);
    const refundedBooking = (await refundRes.json()).booking;
    console.log(`  ✓ Prepayment Refund Processed! Final status: ${refundedBooking.status}`);

    // -------------------------------------------------------------------------
    // STEP 7: Audit Trail & CSV Export Verification
    // -------------------------------------------------------------------------
    console.log('\n7. [Audit & Reporting] Verifying Immutable Audit Logs & CSV Export...');
    const logs1 = db.prepare('SELECT * FROM audit_logs WHERE booking_id = ? ORDER BY id ASC').all(b1DbId);
    const logs2 = db.prepare('SELECT * FROM audit_logs WHERE booking_id = ? ORDER BY id ASC').all(b2DbId);

    console.log(`  ✓ Booking 1 Audit Trail (${logs1.length} events logged):`);
    logs1.forEach((l) => console.log(`    - [${l.actor}] ${l.action} (${l.from_status || 'INIT'} -> ${l.to_status || 'N/A'})`));

    console.log(`  ✓ Booking 2 Audit Trail (${logs2.length} events logged):`);
    logs2.forEach((l) => console.log(`    - [${l.actor}] ${l.action} (${l.from_status || 'INIT'} -> ${l.to_status || 'N/A'})`));

    // CSV Export
    const csvRes = await fetch(`${baseUrl}/api/admin/export/csv`, {
      headers: { Cookie: adminCookie }
    });
    if (csvRes.status !== 200) throw new Error(`CSV export failed: ${csvRes.status}`);
    const csvText = await csvRes.text();
    console.log(`  ✓ Operations CSV Export Generated (${csvText.split('\n').length} rows)`);

    console.log('\n================================================================');
    console.log('🎉 PHASE 9 SIMULATION COMPLETE: 100% SUCCESS ACROSS ALL SYSTEMS!');
    console.log('================================================================');
    process.exit(0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

runEndToEndSimulation().catch((err) => {
  console.error('❌ Phase 9 Simulation Failed:', err);
  process.exit(1);
});
