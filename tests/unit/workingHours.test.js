/**
 * Grace Touch Massage - Working Hours & Lead Time Unit Tests
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { calculateWorkingHoursElapsed, isSlotInBusinessHours, checkLeadTime } from '../../src/services/workingHours.js';
import { DateTime } from 'luxon';
import config from '../../config/default.js';

describe('Working Hours & Lead Time Engine Tests', () => {
  const tz = config.business.timezone;

  test('Calculates elapsed working hours accurately on same business day', () => {
    // Monday 10:00 to 12:00 EAT = 2 working hours
    const start = DateTime.fromISO('2026-11-23T10:00:00', { zone: tz }).toJSDate();
    const end = DateTime.fromISO('2026-11-23T12:00:00', { zone: tz }).toJSDate();

    const result = calculateWorkingHoursElapsed(start, end);
    assert.strictEqual(result.workingHoursElapsed, 2);
    assert.strictEqual(result.eligibleForRefund, true);
  });

  test('Pauses working hours count overnight after 18:00 EAT until 08:00 next day', () => {
    // Monday 17:00 to Tuesday 09:00 EAT
    // Working hours: 17:00-18:00 on Mon (1h) + 08:00-09:00 on Tue (1h) = 2 working hours
    const start = DateTime.fromISO('2026-11-23T17:00:00', { zone: tz }).toJSDate();
    const end = DateTime.fromISO('2026-11-24T09:00:00', { zone: tz }).toJSDate();

    const result = calculateWorkingHoursElapsed(start, end);
    assert.strictEqual(result.workingHoursElapsed, 2);
    assert.strictEqual(result.eligibleForRefund, true);
  });

  test('Excludes Sunday entirely from working hours calculation', () => {
    // Saturday 17:00 to Monday 09:00 EAT
    // Working hours: Sat 17:00-18:00 (1h) + Sun (0h closed) + Mon 08:00-09:00 (1h) = 2 working hours
    const start = DateTime.fromISO('2026-11-28T17:00:00', { zone: tz }).toJSDate();
    const end = DateTime.fromISO('2026-11-30T09:00:00', { zone: tz }).toJSDate();

    const result = calculateWorkingHoursElapsed(start, end);
    assert.strictEqual(result.workingHoursElapsed, 2);
    assert.strictEqual(result.eligibleForRefund, true);
  });

  test('Marks cancellation ineligible for refund after 8 working hours', () => {
    // Monday 08:00 to Monday 17:30 EAT = 9.5 working hours
    const start = DateTime.fromISO('2026-11-23T08:00:00', { zone: tz }).toJSDate();
    const end = DateTime.fromISO('2026-11-23T17:30:00', { zone: tz }).toJSDate();

    const result = calculateWorkingHoursElapsed(start, end);
    assert.strictEqual(result.workingHoursElapsed, 9.5);
    assert.strictEqual(result.eligibleForRefund, false);
    assert.strictEqual(result.maxWorkingHours, 8);
  });

  test('Enforces business operating hours (Mon-Sat 08:00-18:00 EAT)', () => {
    assert.strictEqual(isSlotInBusinessHours('2026-11-23', '08:00').valid, true);
    assert.strictEqual(isSlotInBusinessHours('2026-11-23', '14:00').valid, true);
    assert.strictEqual(isSlotInBusinessHours('2026-11-23', '18:00').valid, true);

    // Before 8:00
    assert.strictEqual(isSlotInBusinessHours('2026-11-23', '07:30').valid, false);
    // After 18:00
    assert.strictEqual(isSlotInBusinessHours('2026-11-23', '19:00').valid, false);
    // Sunday (closed)
    assert.strictEqual(isSlotInBusinessHours('2026-11-29', '11:00').valid, false);
  });

  test('Enforces 24-hour advance booking lead time', () => {
    const now = DateTime.now().setZone(tz);
    const lessThan24 = now.plus({ hours: 10 });
    const moreThan24 = now.plus({ hours: 30 });

    const check1 = checkLeadTime(lessThan24.toFormat('yyyy-MM-dd'), lessThan24.toFormat('HH:mm'));
    assert.strictEqual(check1.valid, false, 'Less than 24h lead time must be invalid');

    const check2 = checkLeadTime(moreThan24.toFormat('yyyy-MM-dd'), moreThan24.toFormat('HH:mm'));
    assert.strictEqual(check2.valid, true, 'More than 24h lead time must be valid');
  });
});
