/**
 * Grace Touch Massage - Public Client API Routes
 */

import express from 'express';
import { receiptUpload } from '../middleware/upload.js';
import { lookupLimiter, bookingSubmissionLimiter } from '../middleware/rateLimiter.js';
import { BookingSubmissionSchema } from '../utils/validation.js';
import {
  getAvailability,
  createBooking,
  getBookingByReference,
  lookupBooking,
  cancelBookingByClient
} from '../services/bookingService.js';
import { generateCalendarEvent } from '../utils/calendar.js';

const router = express.Router();

/**
 * GET /api/availability?date=YYYY-MM-DD
 * Returns available time slots enforcing 24h lead time and capacity
 */
router.get('/availability', (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ error: 'Date query parameter (YYYY-MM-DD) is required' });
    }
    const availability = getAvailability(date);
    res.json(availability);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/bookings
 * Submits new in-home massage booking with optional receipt upload
 */
router.post('/bookings', receiptUpload.single('receiptFile'), async (req, res) => {
  try {
    let payload = { ...req.body };

    // Parse clients array if delivered as multipart string
    if (typeof payload.clients === 'string') {
      try {
        payload.clients = JSON.parse(payload.clients);
      } catch {
        return res.status(400).json({ error: 'Malformed clients payload' });
      }
    }

    // Parse boolean consents if delivered as strings
    if (payload.agreedTerms === 'true') payload.agreedTerms = true;
    if (payload.consentedData === 'true') payload.consentedData = true;
    if (payload.confirmedPolicy === 'true') payload.confirmedPolicy = true;

    // Validate with Zod
    const validationResult = BookingSubmissionSchema.safeParse(payload);
    if (!validationResult.success) {
      const firstIssue = validationResult.error.issues[0];
      let code = 'ERR_VALIDATION_FAILED';
      if (firstIssue.message.includes('18')) code = 'ERR_UNDER_18';
      else if (firstIssue.message.includes('24 hour')) code = 'ERR_LEAD_TIME_24H';
      else if (firstIssue.message.includes('phone') || firstIssue.path.includes('phone')) code = 'ERR_INVALID_PHONE';
      else if (firstIssue.message.includes('Couple Bliss package requires details for both')) code = 'ERR_COUPLE_REQUIRES_TWO';
      else if (firstIssue.message.includes('Terms of Service')) code = 'ERR_TERMS_REQUIRED';
      else if (firstIssue.message.includes('data processing')) code = 'ERR_CONSENT_REQUIRED';
      else if (firstIssue.message.includes('women and couples')) code = 'ERR_POLICY_REQUIRED';
      else if (firstIssue.message.includes('bot detected')) code = 'ERR_SPAM_BOT';

      return res.status(422).json({
        error: firstIssue.message,
        code,
        path: firstIssue.path.join('.'),
        details: validationResult.error.flatten()
      });
    }

    const receiptPath = req.file ? req.file.filename : null;
    const booking = createBooking(validationResult.data, receiptPath);

    res.status(201).json({
      success: true,
      reference: booking.reference,
      booking: {
        reference: booking.reference,
        packageTitle: booking.package_title,
        durationMinutes: booking.duration_minutes,
        totalPrice: booking.total_price,
        prepaymentAmount: booking.prepayment_amount,
        remainingBalance: booking.remaining_balance,
        status: booking.status,
        serviceDate: booking.service_date,
        serviceTime: booking.service_time,
        addressFormatted: booking.address_formatted,
        subcity: booking.subcity,
        paymentMethod: booking.payment_method,
        paymentReference: booking.payment_reference,
        clients: booking.clients,
        cancellationEligibility: booking.cancellationEligibility
      }
    });
  } catch (err) {
    let code = 'ERR_VALIDATION_FAILED';
    if (err.message.includes('15 km') || err.message.includes('perimeter')) code = 'ERR_OUTSIDE_SERVICE_AREA';
    else if (err.message.includes('24 hours')) code = 'ERR_LEAD_TIME_24H';
    else if (err.message.includes('Sunday')) code = 'ERR_SUNDAY_CLOSED';
    else if (err.message.includes('filled') || err.message.includes('unavailable')) code = 'ERR_SLOT_UNAVAILABLE';
    res.status(400).json({ error: err.message, code });
  }
});

/**
 * POST /api/bookings/lookup
 * Secure rate-limited lookup by Reference + Registered Phone Number
 */
router.post('/bookings/lookup', lookupLimiter, (req, res) => {
  try {
    const { reference, phone } = req.body;
    if (!reference || !phone) {
      return res.status(400).json({ error: 'Both Booking Reference and Phone Number are required.' });
    }

    const booking = lookupBooking(reference, phone);
    if (!booking) {
      return res.status(404).json({
        error: 'No booking found matching this reference and phone number. Please check your credentials.',
        code: 'ERR_BOOKING_NOT_FOUND'
      });
    }

    res.json({ success: true, booking });
  } catch (err) {
    res.status(400).json({ error: err.message, code: 'ERR_VALIDATION_FAILED' });
  }
});

/**
 * POST /api/bookings/cancel
 * Client self-service cancellation with 8-working-hour refund window check
 */
router.post('/bookings/cancel', lookupLimiter, (req, res) => {
  try {
    const { reference, phone, reason } = req.body;
    if (!reference || !phone) {
      return res.status(400).json({ error: 'Booking Reference and Phone Number are required.', code: 'ERR_VALIDATION_FAILED' });
    }

    const updated = cancelBookingByClient(reference, phone, reason);

    res.json({
      success: true,
      status: updated.status,
      message: 'Your cancellation has been processed. Your prepayment will be returned by our administration team.',
      booking: updated
    });
  } catch (err) {
    let code = 'ERR_VALIDATION_FAILED';
    if (err.message.includes('expired') || err.message.includes('8 working hours')) code = 'ERR_CANCELLATION_EXPIRED';
    else if (err.message.includes('already')) code = 'ERR_ALREADY_CANCELLED';
    else if (err.message.includes('not found')) code = 'ERR_BOOKING_NOT_FOUND';
    res.status(400).json({ error: err.message, code });
  }
});

/**
 * GET /api/bookings/:reference
 * Returns booking details for confirmation page (sanitized)
 */
router.get('/bookings/:reference', (req, res) => {
  try {
    const booking = getBookingByReference(req.params.reference);
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json({
      success: true,
      booking: {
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
        clients: booking.clients,
        createdAt: booking.created_at,
        cancellationEligibility: booking.cancellationEligibility
      }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/bookings/:reference/calendar
 * Generates and downloads .ics iCalendar file
 */
router.get('/bookings/:reference/calendar', async (req, res) => {
  try {
    const booking = getBookingByReference(req.params.reference);
    if (!booking) {
      return res.status(404).send('Booking reference not found');
    }

    const icsContent = await generateCalendarEvent(booking);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="GraceTouch-${booking.reference}.ics"`);
    res.send(icsContent);
  } catch (err) {
    res.status(500).send('Could not generate calendar file: ' + err.message);
  }
});

export default router;
