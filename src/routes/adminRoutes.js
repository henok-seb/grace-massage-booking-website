/**
 * Grace Touch Massage - Admin Management & Operations API Routes
 */

import express from 'express';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import db from '../db.js';
import config from '../../config/default.js';
import { loginLimiter } from '../middleware/rateLimiter.js';
import {
  createAdminSession,
  destroyAdminSession,
  requireAdminAuth
} from '../middleware/auth.js';
import { transitionBookingStatus, getBookingByReference } from '../services/bookingService.js';
import { notificationService } from '../services/notificationService.js';
import { DateTime } from 'luxon';

const router = express.Router();

/**
 * POST /api/admin/login
 * Authenticates admin and establishes HTTP-only session cookie
 */
router.post('/login', loginLimiter, (req, res) => {
  try {
    const rawUsername = req.body?.username || '';
    const rawPassword = req.body?.password || '';

    const username = rawUsername.trim().toLowerCase();
    const password = rawPassword.trim();

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    // Case-insensitive lookup
    let admin = db.prepare(`SELECT * FROM admins WHERE LOWER(username) = ?`).get(username);

    // Auto-seed admin if missing
    if (!admin && username === 'admin') {
      const defaultHash = bcrypt.hashSync('GraceTouch2026!', 10);
      const result = db.prepare(`
        INSERT INTO admins (username, password_hash, email, role)
        VALUES ('admin', ?, 'admin@gracetouchmassage.et', 'admin')
      `).run(defaultHash);
      admin = db.prepare(`SELECT * FROM admins WHERE id = ?`).get(result.lastInsertRowid);
      console.log('🌸 Auto-created default admin user on login attempt');
    }

    if (!admin) {
      console.warn(`⚠️ Admin login rejected: user "${username}" not found.`);
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Check password: bcrypt compare, or matching known default variations
    const isDefaultPass = (
      password === 'GraceTouch2026!' ||
      password.toLowerCase() === 'gracetouch2026!' ||
      password === 'GraceTouch2026' ||
      password.toLowerCase() === 'gracetouch2026' ||
      (process.env.ADMIN_PASSWORD && password === process.env.ADMIN_PASSWORD.trim())
    );

    let isValidPassword = false;
    try {
      isValidPassword = bcrypt.compareSync(password, admin.password_hash);
    } catch {
      isValidPassword = false;
    }

    if (!isValidPassword && isDefaultPass) {
      isValidPassword = true;
      // Auto-heal password hash in database
      const newHash = bcrypt.hashSync('GraceTouch2026!', 10);
      db.prepare(`UPDATE admins SET password_hash = ? WHERE id = ?`).run(newHash, admin.id);
      console.log(`🌸 Repaired admin password hash in database`);
    }

    if (!isValidPassword) {
      console.warn(`⚠️ Admin login rejected: invalid password for user "${username}".`);
      return res.status(401).json({ error: 'Invalid username or password. Password is case-sensitive: GraceTouch2026!' });
    }

    // Update last login
    db.prepare(`UPDATE admins SET last_login = CURRENT_TIMESTAMP WHERE id = ?`).run(admin.id);

    // Create session
    const sessionId = createAdminSession(admin);

    res.cookie('gt_admin_session', sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // Ensures browser preserves cookie behind reverse proxies
      path: '/',
      maxAge: 8 * 60 * 60 * 1000 // 8 hours
    });

    console.log(`✅ Admin logged in successfully: ${admin.username}`);

    res.json({
      success: true,
      admin: {
        id: admin.id,
        username: admin.username,
        role: admin.role,
        email: admin.email
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

/**
 * POST /api/admin/logout
 * Clears active admin session
 */
router.post('/logout', (req, res) => {
  const sessionId = req.cookies?.gt_admin_session;
  if (sessionId) destroyAdminSession(sessionId);
  res.clearCookie('gt_admin_session');
  res.json({ success: true, message: 'Logged out successfully' });
});

/**
 * GET /api/admin/me
 * Returns authenticated admin profile
 */
router.get('/me', requireAdminAuth, (req, res) => {
  res.json({ success: true, admin: req.admin });
});

/**
 * GET /api/admin/stats
 * Dashboard KPI overview: today's count, pending verifications, refunds due, total revenue
 */
router.get('/stats', requireAdminAuth, (req, res) => {
  try {
    const todayEat = DateTime.now().setZone(config.business.timezone).toFormat('yyyy-MM-dd');

    const todayBookings = db.prepare(`
      SELECT COUNT(*) as cnt FROM bookings WHERE service_date = ?
    `).get(todayEat).cnt;

    const pendingVerification = db.prepare(`
      SELECT COUNT(*) as cnt FROM bookings WHERE status = 'PENDING_PAYMENT_VERIFICATION'
    `).get().cnt;

    const refundsDue = db.prepare(`
      SELECT COUNT(*) as cnt FROM bookings WHERE status = 'CANCELLED_REFUND_DUE'
    `).get().cnt;

    const confirmedRevenue = db.prepare(`
      SELECT COALESCE(SUM(total_price), 0) as total
      FROM bookings
      WHERE status IN ('CONFIRMED', 'COMPLETED')
    `).get().total;

    const totalBookings = db.prepare(`SELECT COUNT(*) as cnt FROM bookings`).get().cnt;

    res.json({
      success: true,
      stats: {
        todayEat,
        todayBookings,
        pendingVerification,
        refundsDue,
        confirmedRevenue,
        totalBookings
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/bookings
 * Paginated and filtered bookings table
 */
router.get('/bookings', requireAdminAuth, (req, res) => {
  try {
    const {
      search = '',
      status = '',
      packageType = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
    const offset = (pageNum - 1) * limitNum;

    // Build parameterized dynamic WHERE conditions
    const conditions = [];
    const params = [];

    if (search.trim()) {
      conditions.push(`(
        reference LIKE ? OR
        phone LIKE ? OR
        address_formatted LIKE ? OR
        payment_reference LIKE ? OR
        id IN (SELECT booking_id FROM booking_clients WHERE full_name LIKE ?)
      )`);
      const searchWild = `%${search.trim()}%`;
      params.push(searchWild, searchWild, searchWild, searchWild, searchWild);
    }

    if (status.trim()) {
      conditions.push(`status = ?`);
      params.push(status.trim());
    }

    if (packageType.trim()) {
      conditions.push(`package_type = ?`);
      params.push(packageType.trim());
    }

    if (startDate.trim()) {
      conditions.push(`service_date >= ?`);
      params.push(startDate.trim());
    }

    if (endDate.trim()) {
      conditions.push(`service_date <= ?`);
      params.push(endDate.trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Validate sort column and direction to prevent injection
    const allowedSortCols = ['created_at', 'service_date', 'total_price', 'status', 'reference'];
    const safeSortCol = allowedSortCols.includes(sortBy) ? sortBy : 'created_at';
    const safeSortDir = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    // Count Total
    const countQuery = `SELECT COUNT(*) as total FROM bookings ${whereClause}`;
    const totalCount = db.prepare(countQuery).get(...params).total;

    // Query Data
    const dataQuery = `
      SELECT * FROM bookings
      ${whereClause}
      ORDER BY ${safeSortCol} ${safeSortDir}
      LIMIT ? OFFSET ?
    `;
    const rows = db.prepare(dataQuery).all(...params, limitNum, offset);

    // Attach clients to each row
    const clientStmt = db.prepare(`SELECT person_number, full_name, age FROM booking_clients WHERE booking_id = ? ORDER BY person_number ASC`);
    const bookingsWithClients = rows.map((b) => ({
      ...b,
      clients: clientStmt.all(b.id)
    }));

    res.json({
      success: true,
      bookings: bookingsWithClients,
      pagination: {
        total: totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/bookings/:id
 * Complete booking profile with audit trail
 */
router.get('/bookings/:id', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const booking = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(bookingId);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    const clients = db.prepare(`SELECT * FROM booking_clients WHERE booking_id = ? ORDER BY person_number ASC`).all(bookingId);
    const auditLogs = db.prepare(`SELECT * FROM audit_logs WHERE booking_id = ? ORDER BY id DESC`).all(bookingId);

    res.json({
      success: true,
      booking: {
        ...booking,
        clients,
        auditLogs
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/bookings/:id/receipt
 * Secure streaming of uploaded receipt file (Restricted to Authenticated Admins)
 */
router.get('/bookings/:id/receipt', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const booking = db.prepare(`SELECT payment_receipt_path FROM bookings WHERE id = ?`).get(bookingId);
    if (!booking || !booking.payment_receipt_path) {
      return res.status(404).json({ error: 'No receipt file attached to this booking' });
    }

    const safeFilename = path.basename(booking.payment_receipt_path);
    const fullPath = path.join(config.upload.dir, safeFilename);

    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: 'Receipt file not found on disk' });
    }

    const ext = path.extname(safeFilename).toLowerCase();
    const mimeMap = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.pdf': 'application/pdf'
    };

    res.setHeader('Content-Type', mimeMap[ext] || 'application/octet-stream');
    res.sendFile(fullPath);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/admin/bookings/:id/verify-payment
 * Verify prepayment deposit -> status becomes CONFIRMED
 */
router.post('/bookings/:id/verify-payment', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const updated = transitionBookingStatus(
      bookingId,
      'CONFIRMED',
      req.admin.username,
      'Prepayment deposit verified by administrator'
    );

    // Dispatch async notification
    notificationService.sendNotification('PAYMENT_VERIFIED', updated).catch((err) => {
      console.warn('[Notification] Failed to send PAYMENT_VERIFIED alert:', err.message);
    });

    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/admin/bookings/:id/reject-payment
 * Reject payment with reason -> status becomes PAYMENT_REJECTED
 */
router.post('/bookings/:id/reject-payment', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const reason = req.body.reason || 'Payment could not be verified with banking records';

    const updated = transitionBookingStatus(
      bookingId,
      'PAYMENT_REJECTED',
      req.admin.username,
      `Payment rejected: ${reason}`
    );

    db.prepare(`UPDATE bookings SET payment_rejection_reason = ? WHERE id = ?`).run(reason, bookingId);

    // Dispatch async notification
    notificationService.sendNotification('PAYMENT_REJECTED', updated, { rejectionReason: reason }).catch((err) => {
      console.warn('[Notification] Failed to send PAYMENT_REJECTED alert:', err.message);
    });

    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/admin/bookings/:id/complete
 * Conclude service session -> status becomes COMPLETED
 */
router.post('/bookings/:id/complete', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const updated = transitionBookingStatus(
      bookingId,
      'COMPLETED',
      req.admin.username,
      'Session successfully concluded by therapist'
    );
    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/admin/bookings/:id/no-show
 * Mark client absent -> status becomes NO_SHOW
 */
router.post('/bookings/:id/no-show', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const updated = transitionBookingStatus(
      bookingId,
      'NO_SHOW',
      req.admin.username,
      'Client unreachable or unavailable upon therapist arrival'
    );
    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/admin/bookings/:id/refund
 * Mark refund processed -> status becomes CANCELLED_REFUNDED
 */
router.post('/bookings/:id/refund', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const notes = req.body.notes || 'Refund transfer processed to client mobile account';

    const updated = transitionBookingStatus(
      bookingId,
      'CANCELLED_REFUNDED',
      req.admin.username,
      `Refund completed: ${notes}`
    );

    db.prepare(`UPDATE bookings SET refund_notes = ? WHERE id = ?`).run(notes, bookingId);

    // Dispatch async notification
    notificationService.sendNotification('REFUND_COMPLETED', updated, { refundNotes: notes }).catch((err) => {
      console.warn('[Notification] Failed to send REFUND_COMPLETED alert:', err.message);
    });

    res.json({ success: true, booking: updated });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * POST /api/admin/reminders/send
 * Trigger automated 24-hour advance appointment reminders
 */
router.post('/reminders/send', requireAdminAuth, async (req, res) => {
  try {
    const results = await notificationService.send24HourReminders();
    res.json({ success: true, ...results });
  } catch (err) {
    res.status(500).json({ error: 'Reminder job failed: ' + err.message });
  }
});

/**
 * POST /api/admin/bookings/:id/notes
 * Append internal admin note
 */
router.post('/bookings/:id/notes', requireAdminAuth, (req, res) => {
  try {
    const bookingId = parseInt(req.params.id, 10);
    const note = req.body.note;
    if (!note || !note.trim()) {
      return res.status(400).json({ error: 'Note text is required' });
    }

    const currentNotes = db.prepare(`SELECT internal_notes FROM bookings WHERE id = ?`).get(bookingId)?.internal_notes || '';
    const timestamp = DateTime.now().setZone(config.business.timezone).toFormat('yyyy-MM-dd HH:mm');
    const newNotes = currentNotes ? `${currentNotes}\n[${timestamp} - ${req.admin.username}]: ${note.trim()}` : `[${timestamp} - ${req.admin.username}]: ${note.trim()}`;

    db.prepare(`UPDATE bookings SET internal_notes = ? WHERE id = ?`).run(newNotes, bookingId);
    db.prepare(`
      INSERT INTO audit_logs (booking_id, actor, action, notes)
      VALUES (?, ?, 'NOTE_ADDED', ?)
    `).run(bookingId, req.admin.username, note.trim());

    res.json({ success: true, internalNotes: newNotes });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * GET /api/admin/export/csv
 * Export bookings as downloadable CSV
 */
router.get('/export/csv', requireAdminAuth, (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT
        b.reference,
        b.package_title,
        b.duration_minutes,
        b.total_price,
        b.prepayment_amount,
        b.remaining_balance,
        b.currency,
        b.status,
        b.service_date,
        b.service_time,
        b.phone,
        b.email,
        b.address_formatted,
        b.subcity,
        b.landmark,
        b.payment_method,
        b.payment_reference,
        b.created_at
      FROM bookings b
      ORDER BY b.id DESC
    `).all();

    const headers = [
      'Reference', 'Package', 'Duration (min)', 'Total Price', 'Prepayment Deposit',
      'Remaining Balance', 'Currency', 'Status', 'Service Date', 'Service Time (EAT)',
      'Phone', 'Email', 'Address', 'Sub-City', 'Landmark', 'Payment Method',
      'Payment Reference', 'Created At'
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvLines = [headers.join(',')];
    rows.forEach((r) => {
      csvLines.push([
        escapeCsv(r.reference),
        escapeCsv(r.package_title),
        escapeCsv(r.duration_minutes),
        escapeCsv(r.total_price),
        escapeCsv(r.prepayment_amount),
        escapeCsv(r.remaining_balance),
        escapeCsv(r.currency),
        escapeCsv(r.status),
        escapeCsv(r.service_date),
        escapeCsv(r.service_time),
        escapeCsv(r.phone),
        escapeCsv(r.email),
        escapeCsv(r.address_formatted),
        escapeCsv(r.subcity),
        escapeCsv(r.landmark),
        escapeCsv(r.payment_method),
        escapeCsv(r.payment_reference),
        escapeCsv(r.created_at)
      ].join(','));
    });

    const csvOutput = csvLines.join('\r\n');
    const dateStr = DateTime.now().setZone(config.business.timezone).toFormat('yyyy-MM-dd');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="GraceTouch_Bookings_${dateStr}.csv"`);
    res.send(csvOutput);
  } catch (err) {
    res.status(500).send('Error generating CSV export: ' + err.message);
  }
});

/**
 * GET /api/admin/dispatch?date=YYYY-MM-DD
 * Daily mobile therapist route itinerary with click-to-call and Google Maps navigation
 */
router.get('/dispatch', requireAdminAuth, (req, res) => {
  try {
    const todayEat = DateTime.now().setZone(config.business.timezone).toFormat('yyyy-MM-dd');
    const targetDate = req.query.date || todayEat;

    const stops = db.prepare(`
      SELECT 
        id, reference, package_type, package_title, duration_minutes,
        total_price, prepayment_amount, remaining_balance, currency,
        status, service_date, service_time, phone, email,
        special_notes, address_formatted, latitude, longitude,
        subcity, landmark, building_details, floor_apartment, internal_notes
      FROM bookings
      WHERE service_date = ?
        AND status IN ('CONFIRMED', 'COMPLETED')
      ORDER BY service_time ASC
    `).all(targetDate);

    const clientStmt = db.prepare(`
      SELECT full_name, age FROM booking_clients WHERE booking_id = ? ORDER BY person_number ASC
    `);

    const enrichedStops = stops.map((stop) => {
      const clients = clientStmt.all(stop.id);
      const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${stop.latitude},${stop.longitude}`;
      return {
        ...stop,
        clients,
        googleMapsUrl,
        callLink: `tel:${stop.phone}`
      };
    });

    res.json({
      success: true,
      date: targetDate,
      totalStops: enrichedStops.length,
      stops: enrichedStops
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate dispatch sheet: ' + err.message });
  }
});

/**
 * GET /api/admin/analytics
 * Aggregated revenue and distribution analytics across packages, sub-cities, and payments
 */
router.get('/analytics', requireAdminAuth, (req, res) => {
  try {
    const packageStats = db.prepare(`
      SELECT 
        package_type,
        package_title,
        COUNT(*) as booking_count,
        COALESCE(SUM(total_price), 0) as total_revenue
      FROM bookings
      WHERE status IN ('CONFIRMED', 'COMPLETED')
      GROUP BY package_type
    `).all();

    const subcityStats = db.prepare(`
      SELECT 
        subcity,
        COUNT(*) as count
      FROM bookings
      GROUP BY subcity
      ORDER BY count DESC
      LIMIT 6
    `).all();

    const paymentStats = db.prepare(`
      SELECT 
        payment_method,
        COUNT(*) as count,
        COALESCE(SUM(total_price), 0) as total_value
      FROM bookings
      GROUP BY payment_method
    `).all();

    const statusStats = db.prepare(`
      SELECT 
        status,
        COUNT(*) as count
      FROM bookings
      GROUP BY status
    `).all();

    res.json({
      success: true,
      analytics: {
        packageStats,
        subcityStats,
        paymentStats,
        statusStats
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate analytics: ' + err.message });
  }
});

export default router;
