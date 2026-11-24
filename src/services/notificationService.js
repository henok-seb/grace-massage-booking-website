/**
 * Grace Touch Massage - Pluggable Notification Service
 * Handles multi-channel alerts (Console, SMTP Email, SMS, Telegram)
 */

import nodemailer from 'nodemailer';
import config from '../../config/default.js';
import db from '../db.js';
import { notificationTemplates } from '../templates/notificationTemplates.js';
import { DateTime } from 'luxon';

class NotificationService {
  constructor() {
    this.emailTransporter = null;
    this.initEmailTransporter();
  }

  /**
   * Initialize SMTP transporter if configured in .env
   */
  initEmailTransporter() {
    if (config.smtp.host && config.smtp.user && config.smtp.pass) {
      try {
        this.emailTransporter = nodemailer.createTransport({
          host: config.smtp.host,
          port: config.smtp.port,
          secure: config.smtp.secure,
          auth: {
            user: config.smtp.user,
            pass: config.smtp.pass
          }
        });
      } catch (err) {
        console.warn('⚠️ SMTP Transporter configuration error:', err.message);
      }
    }
  }

  /**
   * Core notification dispatcher
   * @param {string} event - One of BOOKING_CREATED, PAYMENT_VERIFIED, PAYMENT_REJECTED, BOOKING_CANCELLED, REFUND_COMPLETED, REMINDER_24H
   * @param {object} booking - Booking data object
   * @param {object} options - Optional overrides or extra metadata
   */
  async sendNotification(event, booking, options = {}) {
    const template = notificationTemplates[event];
    if (!template) {
      console.warn(`[Notification] Unknown notification event: ${event}`);
      return { success: false, error: 'Unknown event template' };
    }

    // Determine primary client name if not directly on booking
    let clientName = booking.clientName;
    if (!clientName && booking.id) {
      const primaryClient = db.prepare(
        'SELECT full_name FROM booking_clients WHERE booking_id = ? ORDER BY person_number ASC LIMIT 1'
      ).get(booking.id);
      if (primaryClient) clientName = primaryClient.full_name;
    }

    const payload = {
      ...booking,
      clientName: clientName || booking.full_name || 'Valued Client',
      lookupUrl: `/lookup`,
      rejectionReason: options.rejectionReason || booking.payment_rejection_reason || '',
      refundNotes: options.refundNotes || booking.refund_notes || '',
      eligibleForRefund: options.eligibleForRefund ?? true
    };

    const subject = template.subject(payload);
    const textBody = template.text(payload);
    const htmlBody = template.html(payload);

    const results = {
      event,
      reference: booking.reference,
      channels: {}
    };

    // 1. In-App / Console Channel (Always active)
    results.channels.console = this.dispatchConsole(event, payload, subject, textBody);

    // 2. Email Channel
    const recipientEmail = booking.email;
    if (recipientEmail) {
      results.channels.email = await this.dispatchEmail(recipientEmail, subject, textBody, htmlBody);
    } else {
      results.channels.email = { skipped: true, reason: 'No email address provided by client' };
    }

    // 3. SMS Channel (Pluggable placeholder)
    const recipientPhone = booking.phone;
    if (recipientPhone) {
      results.channels.sms = await this.dispatchSMS(recipientPhone, subject, textBody);
    }

    // 4. Telegram Channel (Pluggable placeholder)
    results.channels.telegram = await this.dispatchTelegram(payload, subject, textBody);

    // 5. Audit Log Entry
    try {
      if (booking.id) {
        db.prepare(`
          INSERT INTO audit_logs (booking_id, actor, action, notes)
          VALUES (?, 'system', 'NOTIFICATION_SENT', ?)
        `).run(booking.id, `Dispatched ${event} alert via [${Object.keys(results.channels).filter(k => !results.channels[k]?.skipped).join(', ')}]`);
      }
    } catch (e) {
      // Best-effort audit log
    }

    return { success: true, results };
  }

  /**
   * Channel 1: Console / Application Logger
   */
  dispatchConsole(event, booking, subject, textBody) {
    const timestamp = DateTime.now().setZone(config.business.timezone).toFormat('yyyy-MM-dd HH:mm:ss');
    console.log(`\n📬 [NOTIFICATION EVENT: ${event}] (${timestamp} EAT)`);
    console.log(`   To: ${booking.clientName} <${booking.phone}> ${booking.email ? `<${booking.email}>` : ''}`);
    console.log(`   Subject: ${subject}`);
    console.log(`   Ref: ${booking.reference} | Package: ${booking.packageTitle || booking.package_title}`);
    console.log('   ---');
    return { success: true, timestamp };
  }

  /**
   * Channel 2: SMTP Email
   */
  async dispatchEmail(to, subject, text, html) {
    if (this.emailTransporter) {
      try {
        const info = await this.emailTransporter.sendMail({
          from: `"${config.business.name}" <${config.smtp.from}>`,
          to,
          subject,
          text,
          html
        });
        return { success: true, messageId: info.messageId, mode: 'live_smtp' };
      } catch (err) {
        console.warn(`[Notification] SMTP delivery failed to ${to}:`, err.message);
        return { success: false, error: err.message, mode: 'live_smtp_failed' };
      }
    } else {
      // SMTP not configured; simulated graceful log
      return {
        success: true,
        mode: 'simulated',
        to,
        subject,
        note: 'SMTP not configured in .env; email simulated successfully.'
      };
    }
  }

  /**
   * Channel 3: SMS Provider (Pluggable Ethio Telecom / Twilio interface)
   */
  async dispatchSMS(phone, subject, text) {
    // Pluggable hook: replace with HTTP call to Ethio telecom SMS Gateway or Twilio
    return {
      success: true,
      provider: 'pluggable_sms_mock',
      recipient: phone,
      summary: text.slice(0, 160) + (text.length > 160 ? '...' : '')
    };
  }

  /**
   * Channel 4: Telegram Bot Provider (Pluggable Telegram Bot interface)
   */
  async dispatchTelegram(booking, subject, text) {
    // Pluggable hook: replace with Telegram Bot API fetch('https://api.telegram.org/bot<token>/sendMessage')
    return {
      success: true,
      provider: 'pluggable_telegram_mock',
      ref: booking.reference
    };
  }

  /**
   * 24-Hour Reminder Engine
   * Finds CONFIRMED bookings scheduled within 24 to 36 hours and dispatches reminders
   */
  async send24HourReminders() {
    const tz = config.business.timezone;
    const tomorrowEat = DateTime.now().setZone(tz).plus({ days: 1 }).toFormat('yyyy-MM-dd');

    const upcomingBookings = db.prepare(`
      SELECT * FROM bookings
      WHERE status = 'CONFIRMED'
        AND service_date = ?
        AND (reminder_sent IS NULL OR reminder_sent = 0)
    `).all(tomorrowEat);

    const dispatched = [];

    for (const b of upcomingBookings) {
      // Hydrate client name
      const primary = db.prepare(
        'SELECT full_name FROM booking_clients WHERE booking_id = ? ORDER BY person_number ASC LIMIT 1'
      ).get(b.id);

      const hydBooking = {
        ...b,
        clientName: primary?.full_name || 'Client',
        packageTitle: b.package_title,
        serviceDate: b.service_date,
        serviceTime: b.service_time,
        addressFormatted: b.address_formatted,
        remainingBalance: b.remaining_balance
      };

      await this.sendNotification('REMINDER_24H', hydBooking);
      db.prepare('UPDATE bookings SET reminder_sent = 1 WHERE id = ?').run(b.id);
      dispatched.push(b.reference);
    }

    return {
      dateChecked: tomorrowEat,
      remindersSent: dispatched.length,
      references: dispatched
    };
  }
}

export const notificationService = new NotificationService();
export default notificationService;
