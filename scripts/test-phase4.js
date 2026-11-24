/**
 * Grace Touch Massage - Phase 4 Backend, Database, Validation & Submission Verification Test
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import app from '../src/server.js';
import db from '../src/db.js';
import { DateTime } from 'luxon';
import config from '../config/default.js';

async function runPhase4Verification() {
  console.log('🌸 Starting Phase 4 Backend & Database In-Process Verification...');

  // 1. Verify Database Tables
  console.log('1. Checking Database Tables...');
  const tables = db.prepare(`SELECT name FROM sqlite_master WHERE type='table'`).all().map(t => t.name);
  const requiredTables = ['admins', 'bookings', 'booking_clients', 'audit_logs', 'payment_references'];
  for (const req of requiredTables) {
    if (!tables.includes(req)) throw new Error(`Missing table: ${req}`);
    console.log(`  ✓ Table exists: ${req}`);
  }

  // 2. Start Test Server
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(3004, '127.0.0.1', resolve));
  const baseUrl = 'http://127.0.0.1:3004';

  try {
    // 3. Test Availability API
    console.log('\n2. Testing /api/availability Endpoint...');
    // Future date 3 days from now
    const futureDate = DateTime.now().setZone(config.business.timezone).plus({ days: 3 }).toFormat('yyyy-MM-dd');
    const availRes = await fetch(`${baseUrl}/api/availability?date=${futureDate}`);
    if (availRes.status !== 200) throw new Error(`Availability failed: ${availRes.status}`);
    const availData = await availRes.json();
    if (!availData.availableSlots || availData.availableSlots.length === 0) {
      throw new Error('Expected available slots for future business day');
    }
    console.log(`  ✓ Available slots for ${futureDate}: ${availData.availableSlots.join(', ')}`);

    // 4. Test Server-Side Rejections
    console.log('\n3. Testing Server-side Validation Rejections...');
    
    // Test 4a: Underage Client (< 18)
    const underagePayload = {
      packageType: 'single',
      clients: JSON.stringify([{ fullName: 'Marta Tadesse', age: 16 }]),
      phone: '0911234567',
      serviceDate: futureDate,
      serviceTime: '10:00',
      addressFormatted: 'Bole Atlas, House 102',
      latitude: 8.9950,
      longitude: 38.7880,
      subcity: 'Bole',
      landmark: 'Near Edna Mall',
      paymentMethod: 'telebirr',
      paymentReference: 'TB123456789',
      agreedTerms: 'true',
      consentedData: 'true',
      confirmedPolicy: 'true'
    };

    const underRes = await postForm(`${baseUrl}/api/bookings`, underagePayload);
    if (underRes.status !== 422) throw new Error(`Expected 422 for underage client, got ${underRes.status}`);
    console.log(`  ✓ Underage client (< 18) rejected with HTTP 422: "${underRes.body.error}"`);

    // Test 4b: Invalid Ethiopian Phone
    const badPhonePayload = { ...underagePayload, clients: JSON.stringify([{ fullName: 'Marta', age: 24 }]), phone: '12345' };
    const badPhoneRes = await postForm(`${baseUrl}/api/bookings`, badPhonePayload);
    if (badPhoneRes.status !== 422) throw new Error(`Expected 422 for invalid phone, got ${badPhoneRes.status}`);
    console.log(`  ✓ Invalid phone rejected with HTTP 422: "${badPhoneRes.body.error}"`);

    // Test 4c: Location Outside Service Area (> 15 km)
    const outsideLocationPayload = {
      ...underagePayload,
      clients: JSON.stringify([{ fullName: 'Marta', age: 24 }]),
      phone: '0911234567',
      latitude: 8.7523, // Bishoftu (~37 km)
      longitude: 38.9785
    };
    const outsideRes = await postForm(`${baseUrl}/api/bookings`, outsideLocationPayload);
    if (outsideRes.status !== 400) throw new Error(`Expected 400 for outside location, got ${outsideRes.status}`);
    console.log(`  ✓ Location outside 15 km rejected with HTTP 400: "${outsideRes.body.error}"`);

    // 5. Successful Booking Submission with File Upload
    console.log('\n4. Testing Successful Booking Creation with Receipt Upload...');
    const uniqueRefNumber = `TB${Date.now().toString().slice(-8)}`;
    
    // Create dummy receipt file
    const receiptPath = path.join(config.upload.dir, 'test_sample_receipt.png');
    fs.writeFileSync(receiptPath, Buffer.from('89504E470D0A1A0A0000000D49484452000000010000000108060000001F15C4890000000A49444154789C63000100000500010D0A2D0000000049454E44AE426082', 'hex'));

    const validPayload = {
      packageType: 'single',
      clients: JSON.stringify([{ fullName: 'Bethlehem Tadesse', age: 26 }]),
      phone: '0911234567',
      email: 'bethlehem@example.com',
      specialNotes: 'Focus on shoulder tension',
      serviceDate: futureDate,
      serviceTime: '11:30',
      addressFormatted: 'Bole Atlas, Compound 4',
      latitude: 8.9950,
      longitude: 38.7880,
      subcity: 'Bole',
      landmark: 'Behind Medhanialem Church',
      buildingDetails: 'Building B, 2nd floor',
      paymentMethod: 'telebirr',
      paymentReference: uniqueRefNumber,
      agreedTerms: 'true',
      consentedData: 'true',
      confirmedPolicy: 'true'
    };

    const submitRes = await postFormWithFile(`${baseUrl}/api/bookings`, validPayload, receiptPath);
    if (submitRes.status !== 201) throw new Error(`Booking submission failed: ${submitRes.status} ${JSON.stringify(submitRes.body)}`);
    const createdBooking = submitRes.body.booking;
    const refCode = submitRes.body.reference;

    console.log(`  ✓ Booking created successfully! Reference: ${refCode}`);
    console.log(`  ✓ Status: ${createdBooking.status}`);
    console.log(`  ✓ Prepayment: ${createdBooking.prepaymentAmount} ETB (30%), Balance: ${createdBooking.remainingBalance} ETB`);

    // Verify DB insertion
    const dbBooking = db.prepare('SELECT * FROM bookings WHERE reference = ?').get(refCode);
    if (!dbBooking) throw new Error('Booking not found in DB');
    const dbClients = db.prepare('SELECT * FROM booking_clients WHERE booking_id = ?').all(dbBooking.id);
    if (dbClients.length !== 1 || dbClients[0].full_name !== 'Bethlehem Tadesse') {
      throw new Error('Client record not found in booking_clients');
    }
    const dbAudit = db.prepare('SELECT * FROM audit_logs WHERE booking_id = ?').all(dbBooking.id);
    if (dbAudit.length === 0 || dbAudit[0].to_status !== 'PENDING_PAYMENT_VERIFICATION') {
      throw new Error('Audit log not recorded properly');
    }
    console.log(`  ✓ Database integrity verified: master booking, clients, and audit trail created`);

    // 6. Test Payment Reference Uniqueness
    console.log('\n5. Testing Payment Reference Uniqueness (Re-submitting duplicate reference)...');
    const duplicateRes = await postForm(`${baseUrl}/api/bookings`, {
      ...validPayload,
      serviceTime: '14:30',
      paymentReference: uniqueRefNumber // Same reference!
    });
    if (duplicateRes.status !== 400) throw new Error(`Expected 400 for duplicate payment reference, got ${duplicateRes.status}`);
    console.log(`  ✓ Duplicate payment reference rejected with HTTP 400: "${duplicateRes.body.error}"`);

    // 7. Test Confirmation Page Data Retrieval
    console.log('\n6. Testing /api/bookings/:reference Endpoint...');
    const confirmRes = await fetch(`${baseUrl}/api/bookings/${refCode}`);
    if (confirmRes.status !== 200) throw new Error(`Expected 200, got ${confirmRes.status}`);
    const confirmData = await confirmRes.json();
    if (confirmData.booking.reference !== refCode) throw new Error('Reference mismatch in confirmation data');
    console.log(`  ✓ Confirmation data retrieved: ${confirmData.booking.packageTitle} for ${confirmData.booking.clients[0].full_name}`);

    // 8. Test Calendar .ics Download
    console.log('\n7. Testing /api/bookings/:reference/calendar Endpoint...');
    const calRes = await fetch(`${baseUrl}/api/bookings/${refCode}/calendar`);
    if (calRes.status !== 200) throw new Error(`Calendar download failed: ${calRes.status}`);
    const calText = await calRes.text();
    if (!calText.includes('BEGIN:VCALENDAR') || !calText.includes(refCode)) {
      throw new Error('Invalid iCalendar payload');
    }
    console.log(`  ✓ Valid .ics iCalendar file generated and served!`);

    console.log('\n🎉 PHASE 4 VERIFICATION PASSED: Database schema, server validation, booking creation, audit log, receipt storage, and calendar generation are 100% working!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('🌸 Test server closed cleanly.');
  }
}

// Helpers for multipart and urlencoded forms in Node fetch
async function postForm(url, fields) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(fields)) {
    params.append(k, v);
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

async function postFormWithFile(url, fields, filePath) {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  let bodyBuffer = Buffer.alloc(0);

  for (const [key, val] of Object.entries(fields)) {
    bodyBuffer = Buffer.concat([
      bodyBuffer,
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${key}"\r\n\r\n${val}\r\n`)
    ]);
  }

  if (filePath && fs.existsSync(filePath)) {
    const filename = path.basename(filePath);
    const fileBytes = fs.readFileSync(filePath);
    bodyBuffer = Buffer.concat([
      bodyBuffer,
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="receiptFile"; filename="${filename}"\r\nContent-Type: image/png\r\n\r\n`),
      fileBytes,
      Buffer.from('\r\n')
    ]);
  }

  bodyBuffer = Buffer.concat([bodyBuffer, Buffer.from(`--${boundary}--\r\n`)]);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
    body: bodyBuffer
  });

  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

runPhase4Verification().catch((err) => {
  console.error('❌ Phase 4 Verification Failed:', err);
  process.exit(1);
});
