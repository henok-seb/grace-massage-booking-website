/**
 * Grace Touch Massage - Working Hours & EAT Timezone Calculations
 * Handles 24-Hour Lead Time and the 8-Working-Hour Cancellation Rule
 */

import { DateTime } from 'luxon';
import config from '../../config/default.js';

const TIMEZONE = config.business.timezone || 'Africa/Addis_Ababa';

/**
 * Convert local service date and time in EAT to UTC ISO String
 * @param {string} dateStr 'YYYY-MM-DD'
 * @param {string} timeStr 'HH:MM'
 * @returns {string} UTC ISO String (e.g. '2026-11-26T07:00:00.000Z')
 */
export function serviceTimeToUtc(dateStr, timeStr) {
  const dt = DateTime.fromFormat(`${dateStr} ${timeStr}`, 'yyyy-MM-dd HH:mm', { zone: TIMEZONE });
  if (!dt.isValid) {
    throw new Error(`Invalid service date/time format: ${dateStr} ${timeStr}`);
  }
  return dt.toUTC().toISO();
}

/**
 * Validate 24-Hour Advance Lead Time Rule
 * @param {string} dateStr 'YYYY-MM-DD'
 * @param {string} timeStr 'HH:MM'
 * @returns {{ valid: boolean, leadHours: number, message?: string }}
 */
export function checkLeadTime(dateStr, timeStr) {
  const serviceDt = DateTime.fromFormat(`${dateStr} ${timeStr}`, 'yyyy-MM-dd HH:mm', { zone: TIMEZONE });
  const now = DateTime.now().setZone(TIMEZONE);

  const diffHours = serviceDt.diff(now, 'hours').hours;
  const minLead = config.policy.leadTimeHours || 24;

  if (diffHours < minLead) {
    return {
      valid: false,
      leadHours: Math.round(diffHours * 10) / 10,
      message: `Selected appointment is ${diffHours.toFixed(1)} hours away. Bookings require at least ${minLead} hours advance notice.`
    };
  }

  return {
    valid: true,
    leadHours: Math.round(diffHours * 10) / 10
  };
}

/**
 * Validate that an appointment slot falls within operating business hours (Mon-Sat 08:00 - 18:00 EAT)
 * @param {string} dateStr 'YYYY-MM-DD'
 * @param {string} timeStr 'HH:MM'
 * @returns {{ valid: boolean, reason?: string }}
 */
export function isSlotInBusinessHours(dateStr, timeStr) {
  const dt = DateTime.fromFormat(`${dateStr} ${timeStr}`, 'yyyy-MM-dd HH:mm', { zone: TIMEZONE });
  if (!dt.isValid) return { valid: false, reason: 'Invalid date/time format' };

  // Sunday is closed
  if (dt.weekday === 7) {
    return { valid: false, reason: 'Appointments are not available on Sundays (Closed)' };
  }

  const hour = dt.hour + dt.minute / 60;
  if (hour < 8 || hour > 18) {
    return { valid: false, reason: 'Appointments are only available between 08:00 and 18:00 EAT' };
  }

  return { valid: true };
}

/**
 * Calculate Elapsed Working Business Hours in EAT
 * Business Hours: Mon-Sat 08:00 - 18:00 (10 hours / 600 mins/day), Sunday closed (0 hours)
 * @param {string|Date} createdAt Timestamp when booking was created
 * @param {string|Date} [currentTime] Optional wall-clock comparison time (default: now)
 * @returns {{
 *   eligibleForRefund: boolean,
 *   workingMinutesElapsed: number,
 *   workingHoursElapsed: number,
 *   maxWorkingHours: number,
 *   policyMessage: string
 * }}
 */
export function calculateWorkingHoursElapsed(createdAt, currentTime = new Date()) {
  const startDt = DateTime.fromJSDate(new Date(createdAt)).setZone(TIMEZONE);
  const endDt = DateTime.fromJSDate(new Date(currentTime)).setZone(TIMEZONE);

  if (endDt < startDt) {
    return {
      eligibleForRefund: true,
      workingMinutesElapsed: 0,
      workingHoursElapsed: 0,
      maxWorkingHours: config.policy.cancellationWorkingHours || 8,
      policyMessage: 'Eligible for refund'
    };
  }

  let totalWorkingMinutes = 0;
  let cursor = startDt;

  // Step through each day from start to end
  while (cursor <= endDt) {
    const weekday = cursor.weekday; // 1 = Monday, ..., 6 = Saturday, 7 = Sunday

    // Sunday (7) is closed - 0 working minutes
    if (weekday !== 7) {
      // Working window for this day: 08:00 to 18:00 EAT
      const dayWorkStart = cursor.set({ hour: 8, minute: 0, second: 0, millisecond: 0 });
      const dayWorkEnd = cursor.set({ hour: 18, minute: 0, second: 0, millisecond: 0 });

      // Calculate overlap between [cursorDayStart, cursorDayEnd] and [startDt, endDt]
      const windowStart = DateTime.max(dayWorkStart, startDt);
      const windowEnd = DateTime.min(dayWorkEnd, endDt);

      if (windowEnd > windowStart) {
        const overlapMinutes = windowEnd.diff(windowStart, 'minutes').minutes;
        totalWorkingMinutes += Math.max(0, overlapMinutes);
      }
    }

    // Move to next calendar day at midnight
    cursor = cursor.plus({ days: 1 }).startOf('day');
  }

  const maxWorkingHours = config.policy.cancellationWorkingHours || 8;
  const maxWorkingMinutes = maxWorkingHours * 60; // 480 minutes
  const workingHoursElapsed = Math.round((totalWorkingMinutes / 60) * 10) / 10;
  const eligible = totalWorkingMinutes <= maxWorkingMinutes;

  return {
    eligibleForRefund: eligible,
    workingMinutesElapsed: Math.round(totalWorkingMinutes),
    workingHoursElapsed,
    maxWorkingHours,
    policyMessage: eligible
      ? `Within the ${maxWorkingHours} working hours cancellation grace period (${workingHoursElapsed}h elapsed). Prepayment will be refunded.`
      : `Exceeded the ${maxWorkingHours} working hours cancellation grace period (${workingHoursElapsed}h elapsed). Prepayment is non-refundable.`
  };
}
