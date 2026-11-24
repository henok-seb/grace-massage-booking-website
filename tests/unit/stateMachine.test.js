/**
 * Grace Touch Massage - Booking State Machine Unit Tests
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { ALLOWED_TRANSITIONS } from '../../src/services/bookingService.js';

describe('Booking State Machine Lifecycle Rules', () => {
  test('Initial state allows verification, rejection, or early cancellation', () => {
    const fromPending = ALLOWED_TRANSITIONS.PENDING_PAYMENT_VERIFICATION;
    assert.deepStrictEqual(fromPending, ['CONFIRMED', 'PAYMENT_REJECTED', 'CANCELLED_REFUND_DUE']);
  });

  test('CONFIRMED allows completion, no-show, or cancellation', () => {
    const fromConfirmed = ALLOWED_TRANSITIONS.CONFIRMED;
    assert.deepStrictEqual(fromConfirmed, ['COMPLETED', 'NO_SHOW', 'CANCELLED_REFUND_DUE']);
  });

  test('CANCELLED_REFUND_DUE transitions only to CANCELLED_REFUNDED', () => {
    const fromRefundDue = ALLOWED_TRANSITIONS.CANCELLED_REFUND_DUE;
    assert.deepStrictEqual(fromRefundDue, ['CANCELLED_REFUNDED']);
  });

  test('Terminal states forbid further transitions', () => {
    assert.deepStrictEqual(ALLOWED_TRANSITIONS.COMPLETED, []);
    assert.deepStrictEqual(ALLOWED_TRANSITIONS.NO_SHOW, []);
    assert.deepStrictEqual(ALLOWED_TRANSITIONS.CANCELLED_REFUNDED, []);
    assert.deepStrictEqual(ALLOWED_TRANSITIONS.PAYMENT_REJECTED, []);
  });

  test('Disallows invalid transition from COMPLETED to CANCELLED_REFUND_DUE', () => {
    const allowed = ALLOWED_TRANSITIONS.COMPLETED.includes('CANCELLED_REFUND_DUE');
    assert.strictEqual(allowed, false);
  });

  test('Disallows invalid transition from CANCELLED_REFUNDED to CONFIRMED', () => {
    const allowed = ALLOWED_TRANSITIONS.CANCELLED_REFUNDED.includes('CONFIRMED');
    assert.strictEqual(allowed, false);
  });
});
