/**
 * Grace Touch Massage - Booking Service & Lifecycle State Machine
 */

import db from '../db.js';
import config from '../../config/default.js';
import { serviceTimeToUtc, checkLeadTime, calculateWorkingHoursElapsed } from './workingHours.js';
import { validateServiceArea } from './locationService.js';
import { normalizePhone } from '../utils/validation.js';
import { notificationService } from './notificationService.js';
import { DateTime } from 'luxon';

// Valid Lifecycle Transitions Map
export const ALLOWED_TRANSITIONS = {
  PENDING_PAYMENT_VERIFICATION: ['CONFIRMED', 'PAYMENT_REJECTED', 'CANCELLED_REFUND_DUE'],
  CONFIRMED: ['COMPLETED', 'NO_SHOW', 'CANCELLED_REFUND_DUE'],
  PAYMENT_REJECTED: [],
  CANCELLED_REFUND_DUE: ['CANCELLED_REFUNDED'],
  CANCELLED_REFUNDED: [],
  COMPLETED: [],
  NO_SHOW: []
};

/**
 * Generate sequential, unique booking reference: GT-YYYY-00001
 */
export function generateBookingReference() {
  const currentYear = new Date().getFullYear();
  const countRow = db.prepare(`
    SELECT COUNT(*) as count FROM bookings WHERE reference LIKE ?
  `).get(`GT-${currentYear}-%`);

  const nextSeq = (countRow?.count || 0) + 1;
  const padded = String(nextSeq).padStart(5, '0');
  return `GT-${currentYear}-${padded}`;
}

/**
 * Get available time slots for a given date in EAT
 * Enforces 24-hour advance lead time and therapist concurrent capacity limit
 */
export function getAvailability(dateStr) {
  const dt = DateTime.fromISO(dateStr, { zone: config.business.timezone });
  if (!dt.isValid) {
    throw new Error('Invalid date format. Expected YYYY-MM-DD');
  }

  // Check if Sunday (closed)
  if (dt.weekday === 7) {
    return { date: dateStr, isWorkingDay: false, availableSlots: [] };
  }

  const allSlots = ['08:30', '10:00', '11:30', '13:00', '14:30', '16:00', '17:00'];
  const capacity = config.policy.therapistCapacity || 2;

  // Query booked appointments for this date
  const bookedRows = db.prepare(`
    SELECT service_time, COUNT(*) as booked_count
    FROM bookings
    WHERE service_date = ?
      AND status IN ('PENDING_PAYMENT_VERIFICATION', 'CONFIRMED')
    GROUP BY service_time
  `).all(dateStr);

  const bookedMap = new Map();
  bookedRows.forEach((r) => bookedMap.set(r.service_time, r.booked_count));

  // Filter slots
  const availableSlots = allSlots.filter((time) => {
    // 1. Capacity check
    const booked = bookedMap.get(time) || 0;
    if (booked >= capacity) return false;

    // 2. 24-Hour lead time check
    const lead = checkLeadTime(dateStr, time);
    return lead.valid;
  });

  return {
    date: dateStr,
    isWorkingDay: true,
    availableSlots
  };
}

/**
 * Create a new booking within an atomic SQLite transaction
 */
export function createBooking(data, receiptFilePath = null) {
  const leadCheck = checkLeadTime(data.serviceDate, data.serviceTime);
  if (!leadCheck.valid) {
    throw new Error(leadCheck.message || 'Bookings require at least 24 hours advance notice.');
  }

  const locCheck = validateServiceArea(data.latitude, data.longitude, data.subcity);
  if (!locCheck.valid) {
    throw new Error(locCheck.reason || 'Service address is outside our operating area.');
  }

  const serviceDatetimeUtc = serviceTimeToUtc(data.serviceDate, data.serviceTime);

  // Check payment reference uniqueness
  const existingRef = db.prepare(`
    SELECT id FROM payment_references WHERE reference_number = ?
  `).get(data.paymentReference);

  if (existingRef) {
    throw new Error(`Transaction reference "${data.paymentReference}" has already been submitted for another booking.`);
  }

  // Package Math
  const pkgConfig = config.packages.find((p) => p.id === data.packageType);
  if (!pkgConfig) {
    throw new Error(`Unknown package type: ${data.packageType}`);
  }

  const prepayRate = config.policy.prepaymentPercentage || 0.30;
  const totalPrice = pkgConfig.price;
  const prepaymentAmount = Math.round(totalPrice * prepayRate * 100) / 100;
  const remainingBalance = Math.round((totalPrice - prepaymentAmount) * 100) / 100;

  // Execute in atomic transaction
  const insertTransaction = db.transaction(() => {
    // Slot capacity check inside transaction to prevent race conditions
    const capacity = config.policy.therapistCapacity || 2;
    const currentSlotCount = db.prepare(`
      SELECT COUNT(*) as cnt
      FROM bookings
      WHERE service_date = ? AND service_time = ?
        AND status IN ('PENDING_PAYMENT_VERIFICATION', 'CONFIRMED')
    `).get(data.serviceDate, data.serviceTime).cnt;

    if (currentSlotCount >= capacity) {
      throw new Error(`The appointment slot at ${data.serviceTime} on ${data.serviceDate} has just been filled. Please choose another time.`);
    }

    const reference = generateBookingReference();

    // Insert master booking
    const insertBookingStmt = db.prepare(`
      INSERT INTO bookings (
        reference, package_type, package_title, duration_minutes,
        total_price, prepayment_amount, remaining_balance, currency,
        status, service_date, service_time, service_datetime_utc,
        phone, email, special_notes,
        address_formatted, latitude, longitude, subcity,
        building_details, landmark, floor_apartment,
        payment_method, payment_reference, payment_receipt_path, language
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?, 'ETB',
        'PENDING_PAYMENT_VERIFICATION', ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?
      )
    `);

    const result = insertBookingStmt.run(
      reference,
      pkgConfig.id,
      pkgConfig.title,
      pkgConfig.durationMinutes,
      totalPrice,
      prepaymentAmount,
      remainingBalance,
      data.serviceDate,
      data.serviceTime,
      serviceDatetimeUtc,
      data.phone,
      data.email || null,
      data.specialNotes || null,
      data.addressFormatted,
      data.latitude,
      data.longitude,
      data.subcity,
      data.buildingDetails || null,
      data.landmark,
      data.floorApartment || null,
      data.paymentMethod,
      data.paymentReference,
      receiptFilePath,
      data.language || 'en'
    );

    const bookingId = result.lastInsertRowid;

    // Insert clients
    const insertClientStmt = db.prepare(`
      INSERT INTO booking_clients (booking_id, person_number, full_name, age, gender)
      VALUES (?, ?, ?, ?, ?)
    `);

    data.clients.forEach((c, idx) => {
      insertClientStmt.run(bookingId, idx + 1, c.fullName, c.age, null);
    });

    // Insert unique payment reference
    db.prepare(`
      INSERT INTO payment_references (method, reference_number, booking_id)
      VALUES (?, ?, ?)
    `).run(data.paymentMethod, data.paymentReference, bookingId);

    // Record audit log
    db.prepare(`
      INSERT INTO audit_logs (booking_id, actor, action, from_status, to_status, notes)
      VALUES (?, 'client', 'CREATED', NULL, 'PENDING_PAYMENT_VERIFICATION', 'Booking submitted by client with prepayment details')
    `).run(bookingId);

    return { bookingId, reference };
  });

  const { bookingId, reference } = insertTransaction();
  const createdBooking = getBookingByReference(reference);

  // Dispatch asynchronous booking created notification
  notificationService.sendNotification('BOOKING_CREATED', createdBooking).catch((err) => {
    console.warn(`[Notification] Failed to send BOOKING_CREATED alert:`, err.message);
  });

  return createdBooking;
}

/**
 * Fetch complete booking profile by reference
 */
export function getBookingByReference(reference) {
  const booking = db.prepare(`SELECT * FROM bookings WHERE reference = ?`).get(reference);
  if (!booking) return null;

  const clients = db.prepare(`
    SELECT person_number, full_name, age
    FROM booking_clients
    WHERE booking_id = ?
    ORDER BY person_number ASC
  `).all(booking.id);

  const cancellationEligibility = calculateWorkingHoursElapsed(booking.created_at);

  return {
    ...booking,
    clients,
    cancellationEligibility
  };
}

/**
 * Transition booking status and record audit log entry
 */
export function transitionBookingStatus(bookingId, toStatus, actor = 'admin', notes = '') {
  const booking = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(bookingId);
  if (!booking) throw new Error('Booking not found');

  const fromStatus = booking.status;
  const validNext = ALLOWED_TRANSITIONS[fromStatus] || [];

  if (!validNext.includes(toStatus)) {
    throw new Error(`Illegal state transition from "${fromStatus}" to "${toStatus}"`);
  }

  const tx = db.transaction(() => {
    const updates = {
      status: toStatus,
      updated_at: new Date().toISOString()
    };

    if (toStatus === 'CONFIRMED') updates.payment_verified_at = new Date().toISOString();
    if (toStatus === 'CANCELLED_REFUND_DUE') updates.cancelled_at = new Date().toISOString();
    if (toStatus === 'CANCELLED_REFUNDED') updates.refunded_at = new Date().toISOString();

    db.prepare(`
      UPDATE bookings
      SET status = ?,
          payment_verified_at = COALESCE(?, payment_verified_at),
          cancelled_at = COALESCE(?, cancelled_at),
          refunded_at = COALESCE(?, refunded_at),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
      toStatus,
      updates.payment_verified_at || null,
      updates.cancelled_at || null,
      updates.refunded_at || null,
      bookingId
    );

    db.prepare(`
      INSERT INTO audit_logs (booking_id, actor, action, from_status, to_status, notes)
      VALUES (?, ?, 'STATUS_CHANGE', ?, ?, ?)
    `).run(bookingId, actor, fromStatus, toStatus, notes);
  });

  tx();
  return getBookingByReference(booking.reference);
}

/**
 * Client Self-Service: Secure Lookup by Reference + Phone Number
 */
export function lookupBooking(reference, rawPhone) {
  const normalizedPhone = normalizePhone(rawPhone);
  if (!reference || !normalizedPhone) return null;

  const booking = db.prepare(`
    SELECT * FROM bookings
    WHERE reference = ? AND phone = ?
  `).get(reference.trim().toUpperCase(), normalizedPhone);

  if (!booking) return null;

  const clients = db.prepare(`
    SELECT person_number, full_name, age
    FROM booking_clients
    WHERE booking_id = ?
    ORDER BY person_number ASC
  `).all(booking.id);

  const cancellationEligibility = calculateWorkingHoursElapsed(booking.created_at);

  return {
    reference: booking.reference,
    packageTitle: booking.package_title,
    packageType: booking.package_type,
    durationMinutes: booking.duration_minutes,
    totalPrice: booking.total_price,
    prepaymentAmount: booking.prepayment_amount,
    remainingBalance: booking.remaining_balance,
    currency: booking.currency,
    status: booking.status,
    serviceDate: booking.service_date,
    serviceTime: booking.service_time,
    phone: booking.phone,
    email: booking.email,
    addressFormatted: booking.address_formatted,
    subcity: booking.subcity,
    landmark: booking.landmark,
    buildingDetails: booking.building_details,
    paymentMethod: booking.payment_method,
    paymentReference: booking.payment_reference,
    hasReceipt: Boolean(booking.payment_receipt_path),
    clients,
    createdAt: booking.created_at,
    cancelledAt: booking.cancelled_at,
    refundedAt: booking.refunded_at,
    cancellationEligibility
  };
}

/**
 * Client Self-Service: Cancel Booking with 8-Working-Hour Rule Enforcement
 */
export function cancelBookingByClient(reference, rawPhone, reason = '') {
  const normalizedPhone = normalizePhone(rawPhone);
  if (!reference || !normalizedPhone) {
    throw new Error('Both booking reference and registered phone number are required.');
  }

  const booking = db.prepare(`
    SELECT * FROM bookings
    WHERE reference = ? AND phone = ?
  `).get(reference.trim().toUpperCase(), normalizedPhone);

  if (!booking) {
    throw new Error('No appointment found matching this reference and phone number.');
  }

  if (['CANCELLED_REFUND_DUE', 'CANCELLED_REFUNDED'].includes(booking.status)) {
    throw new Error('This booking is already cancelled.');
  }

  if (booking.status === 'COMPLETED') {
    throw new Error('Completed sessions cannot be cancelled.');
  }

  // Calculate working hours elapsed
  const eligibility = calculateWorkingHoursElapsed(booking.created_at);
  if (!eligibility.eligibleForRefund) {
    throw new Error(
      `Cancellation window has expired (${eligibility.workingHoursElapsed} working hours elapsed, limit is ${eligibility.maxWorkingHours} working hours). As per our policy, prepayments are non-refundable after this window.`
    );
  }

  // Valid transition to CANCELLED_REFUND_DUE
  transitionBookingStatus(
    booking.id,
    'CANCELLED_REFUND_DUE',
    'client',
    reason ? `Cancelled by client: ${reason}` : 'Cancelled by client within 8-working-hour window'
  );

  // Record cancellation reason
  if (reason) {
    db.prepare(`UPDATE bookings SET cancellation_reason = ? WHERE id = ?`).run(reason, booking.id);
  }

  // Dispatch asynchronous cancellation notification
  notificationService.sendNotification('BOOKING_CANCELLED', booking, {
    eligibleForRefund: eligibility.eligibleForRefund,
    cancellationReason: reason
  }).catch((err) => {
    console.warn(`[Notification] Failed to send BOOKING_CANCELLED alert:`, err.message);
  });

  return lookupBooking(reference, rawPhone);
}

