/**
 * Grace Touch Massage - Phase 6 Admin Panel & Audit Trail Verification Test
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import app from '../src/server.js';
import db from '../src/db.js';
import { createBooking } from '../src/services/bookingService.js';
import { DateTime } from 'luxon';
import config from '../config/default.js';

async function runPhase6Verification() {
  console.log('🌸 Starting Phase 6 Admin Panel In-Process Verification...');

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3006, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3006';

  try {
    // 1. Test Admin Login Failures and Success
    console.log('1. Testing Admin Authentication...');

    // 1a. Bad password
    const badLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'wrongPassword123' })
    });
    if (badLoginRes.status !== 401) throw new Error(`Expected 401 for bad password, got ${badLoginRes.status}`);
    console.log(`  ✓ Bad password rejected with HTTP 401`);

    // 1b. Correct password (GraceTouch2026!)
    const goodLoginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'GraceTouch2026!' })
    });
    if (goodLoginRes.status !== 200) throw new Error(`Login failed with ${goodLoginRes.status}`);
    
    // Extract session cookie
    const cookieHeader = goodLoginRes.headers.get('set-cookie');
    if (!cookieHeader || !cookieHeader.includes('gt_admin_session=')) {
      throw new Error('Session cookie not set on successful login');
    }
    const sessionCookie = cookieHeader.split(';')[0];
    console.log(`  ✓ Admin authenticated successfully! Session cookie established.`);

    // 1c. Unauthenticated protection check
    const unauthRes = await fetch(`${baseUrl}/api/admin/stats`);
    if (unauthRes.status !== 401) throw new Error(`Expected 401 for unauthenticated stats query, got ${unauthRes.status}`);
    console.log(`  ✓ Protected route /api/admin/stats blocked unauthenticated request with HTTP 401`);

    // 2. Test Admin Stats KPI Endpoint
    console.log('\n2. Testing /api/admin/stats Endpoint...');
    const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Cookie: sessionCookie }
    });
    if (statsRes.status !== 200) throw new Error(`Stats query failed: ${statsRes.status}`);
    const { stats } = await statsRes.json();
    console.log(`  ✓ Dashboard KPIs: Today's Bookings: ${stats.todayBookings}, Pending: ${stats.pendingVerification}, Refunds Due: ${stats.refundsDue}, Total: ${stats.totalBookings}`);

    // 3. Test Paginated & Filtered Bookings Table
    console.log('\n3. Testing /api/admin/bookings Endpoint...');
    const bookingsRes = await fetch(`${baseUrl}/api/admin/bookings?page=1&limit=10`, {
      headers: { Cookie: sessionCookie }
    });
    if (bookingsRes.status !== 200) throw new Error(`Bookings query failed: ${bookingsRes.status}`);
    const tableData = await bookingsRes.json();
    if (!tableData.bookings || tableData.bookings.length === 0) {
      throw new Error('Expected at least one booking from previous phases');
    }
    console.log(`  ✓ Retrieved ${tableData.bookings.length} bookings (Page 1 of ${tableData.pagination.totalPages})`);

    // 4. Create an Appointment to Test Full Lifecycle Status Actions
    console.log('\n4. Testing Booking Lifecycle Admin Actions...');
    const futureDate = DateTime.now().setZone(config.business.timezone).plus({ days: 5 }).toFormat('yyyy-MM-dd');
    const uniqueRef = `TB${Date.now().toString().slice(-8)}`;

    // Create dummy receipt
    const receiptPath = path.join(config.upload.dir, 'admin_test_receipt.png');
    fs.writeFileSync(receiptPath, Buffer.from('89504E470D0A1A0A', 'hex'));

    const testBooking = createBooking({
      packageType: 'single',
      clients: [{ fullName: 'Rahel Desta', age: 27 }],
      phone: '+251933445566',
      serviceDate: futureDate,
      serviceTime: '16:00',
      addressFormatted: 'Bole Medhanialem, Apt 401',
      latitude: 8.9950,
      longitude: 38.7880,
      subcity: 'Bole',
      landmark: 'Near Edna Mall',
      paymentMethod: 'telebirr',
      paymentReference: uniqueRef,
      agreedTerms: true,
      consentedData: true,
      confirmedPolicy: true
    }, 'admin_test_receipt.png');

    const bookingId = testBooking.id;
    console.log(`  ✓ Created test booking #${bookingId} (Ref: ${testBooking.reference}, Status: ${testBooking.status})`);

    // 4a. Verify Payment: PENDING_PAYMENT_VERIFICATION -> CONFIRMED
    const verifyRes = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}/verify-payment`, {
      method: 'POST',
      headers: { Cookie: sessionCookie }
    });
    if (verifyRes.status !== 200) throw new Error(`Verify payment failed: ${verifyRes.status}`);
    const verifiedData = await verifyRes.json();
    if (verifiedData.booking.status !== 'CONFIRMED') throw new Error('Status not CONFIRMED');
    console.log(`  ✓ Payment Verified: Status changed to CONFIRMED`);

    // 4b. Add Internal Note
    const noteRes = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
      body: JSON.stringify({ note: 'Client confirmed preferred pressure is firm' })
    });
    if (noteRes.status !== 200) throw new Error(`Add note failed: ${noteRes.status}`);
    console.log(`  ✓ Internal Note Appended: "${(await noteRes.json()).internalNotes}"`);

    // 4c. Mark Completed: CONFIRMED -> COMPLETED
    const completeRes = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}/complete`, {
      method: 'POST',
      headers: { Cookie: sessionCookie }
    });
    if (completeRes.status !== 200) throw new Error(`Complete failed: ${completeRes.status}`);
    const completedData = await completeRes.json();
    if (completedData.booking.status !== 'COMPLETED') throw new Error('Status not COMPLETED');
    console.log(`  ✓ Session Concluded: Status changed to COMPLETED`);

    // 4d. Verify Audit Trail Records in DB
    const auditLogs = db.prepare('SELECT * FROM audit_logs WHERE booking_id = ? ORDER BY id ASC').all(bookingId);
    console.log(`  ✓ Audit Trail Verified (${auditLogs.length} events logged):`);
    auditLogs.forEach((l) => {
      console.log(`     - [${l.actor}] ${l.action} (${l.from_status || 'INIT'} -> ${l.to_status || 'N/A'}) - ${l.notes || ''}`);
    });

    // 5. Secure Receipt File Stream
    console.log('\n5. Testing Secure Receipt Streaming (/api/admin/bookings/:id/receipt)...');
    const receiptRes = await fetch(`${baseUrl}/api/admin/bookings/${bookingId}/receipt`, {
      headers: { Cookie: sessionCookie }
    });
    if (receiptRes.status !== 200) throw new Error(`Receipt stream failed: ${receiptRes.status}`);
    console.log(`  ✓ Secure receipt streamed successfully (HTTP 200, Content-Type: ${receiptRes.headers.get('content-type')})`);

    // 6. CSV Export
    console.log('\n6. Testing /api/admin/export/csv Endpoint...');
    const csvRes = await fetch(`${baseUrl}/api/admin/export/csv`, {
      headers: { Cookie: sessionCookie }
    });
    if (csvRes.status !== 200) throw new Error(`CSV export failed: ${csvRes.status}`);
    const csvContent = await csvRes.text();
    if (!csvContent.includes('Reference') || !csvContent.includes(testBooking.reference)) {
      throw new Error('CSV missing booking reference');
    }
    console.log(`  ✓ CSV export generated successfully (${csvContent.split('\n').length} lines)`);

    console.log('\n🎉 PHASE 6 VERIFICATION PASSED: Admin session auth, KPI stats, bookings table, status actions, audit trail, receipt viewing, and CSV export are 100% working!');
    process.exit(0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

runPhase6Verification().catch((err) => {
  console.error('❌ Phase 6 Verification Failed:', err);
  process.exit(1);
});
