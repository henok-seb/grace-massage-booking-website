/**
 * Grace Touch Massage - Pricing Calculation Unit Tests
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import config from '../../config/default.js';

describe('Pricing Calculation & Policy Tests', () => {
  test('Single package pricing and prepayment math', () => {
    const singlePkg = config.packages.find((p) => p.id === 'single');
    assert.ok(singlePkg, 'Single package exists');
    assert.strictEqual(singlePkg.price, 1500, 'Single package default price is 1500 ETB');
    assert.strictEqual(singlePkg.durationMinutes, 60, 'Single package duration is 60 minutes');

    const percentage = config.policy.prepaymentPercentage; // 0.30 (30%)
    const fraction = percentage <= 1 ? percentage : percentage / 100;
    assert.strictEqual(fraction, 0.3, 'Prepayment policy is 30%');

    const expectedDeposit = Math.round((singlePkg.price * fraction) * 100) / 100;
    const expectedRemaining = Math.round((singlePkg.price - expectedDeposit) * 100) / 100;

    assert.strictEqual(expectedDeposit, 450, '30% deposit of 1500 ETB is 450 ETB');
    assert.strictEqual(expectedRemaining, 1050, 'Remaining balance of 1500 ETB is 1050 ETB');
    assert.strictEqual(expectedDeposit + expectedRemaining, singlePkg.price, 'Deposit + balance equals total price');
  });

  test('Couple package pricing and prepayment math', () => {
    const couplePkg = config.packages.find((p) => p.id === 'couple');
    assert.ok(couplePkg, 'Couple package exists');
    assert.strictEqual(couplePkg.price, 2800, 'Couple package default price is 2800 ETB');
    assert.strictEqual(couplePkg.durationMinutes, 60, 'Couple package duration is 60 minutes');

    const percentage = config.policy.prepaymentPercentage; // 0.30
    const fraction = percentage <= 1 ? percentage : percentage / 100;
    const expectedDeposit = Math.round((couplePkg.price * fraction) * 100) / 100;
    const expectedRemaining = Math.round((couplePkg.price - expectedDeposit) * 100) / 100;

    assert.strictEqual(expectedDeposit, 840, '30% deposit of 2800 ETB is 840 ETB');
    assert.strictEqual(expectedRemaining, 1960, 'Remaining balance of 2800 ETB is 1960 ETB');
    assert.strictEqual(expectedDeposit + expectedRemaining, couplePkg.price, 'Deposit + balance equals total price');
  });

  test('Currency is ETB across all packages and policies', () => {
    assert.strictEqual(config.business.currency, 'ETB');
  });
});
