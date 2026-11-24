/**
 * Grace Touch Massage - Input Validation & Ethiopian Phone Normalizer Tests
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, ClientSchema, BookingSubmissionSchema } from '../../src/utils/validation.js';

describe('Validation & Normalization Tests', () => {
  describe('Ethiopian Phone Normalizer', () => {
    test('Normalizes 09XXXXXXXX to +2519XXXXXXXX', () => {
      assert.strictEqual(normalizePhone('0911223344'), '+251911223344');
      assert.strictEqual(normalizePhone('0912 34 56 78'), '+251912345678');
      assert.strictEqual(normalizePhone('0912-345-678'), '+251912345678');
    });

    test('Normalizes 07XXXXXXXX (Safaricom) to +2517XXXXXXXX', () => {
      assert.strictEqual(normalizePhone('0711223344'), '+251711223344');
      assert.strictEqual(normalizePhone('0712 345 678'), '+251712345678');
    });

    test('Handles already normalized +251 format', () => {
      assert.strictEqual(normalizePhone('+251911223344'), '+251911223344');
      assert.strictEqual(normalizePhone('+251711223344'), '+251711223344');
      assert.strictEqual(normalizePhone('251911223344'), '+251911223344');
    });

    test('Rejects invalid phone numbers', () => {
      assert.strictEqual(normalizePhone('0111223344'), null, 'Landlines not permitted');
      assert.strictEqual(normalizePhone('12345'), null);
      assert.strictEqual(normalizePhone('0811223344'), null);
      assert.strictEqual(normalizePhone('abcdefghijk'), null);
      assert.strictEqual(normalizePhone(''), null);
      assert.strictEqual(normalizePhone(null), null);
    });
  });

  describe('Client Age & Consent Verification', () => {
    test('Accepts clients 18 years or older', () => {
      const validClient = ClientSchema.safeParse({ fullName: 'Helen Tadesse', age: 18 });
      assert.strictEqual(validClient.success, true);

      const olderClient = ClientSchema.safeParse({ fullName: 'Abeba Tesfaye', age: 45 });
      assert.strictEqual(olderClient.success, true);
    });

    test('Rejects clients under 18 years of age with friendly error', () => {
      const minor = ClientSchema.safeParse({ fullName: 'Minor Person', age: 17 });
      assert.strictEqual(minor.success, false);
      assert.match(minor.error.issues[0].message, /18 years of age/i);
    });
  });

  describe('Booking Submission Schema & Honeypot', () => {
    const baseValidBooking = {
      packageType: 'single',
      clients: [{ fullName: 'Bethlehem Desta', age: 26 }],
      phone: '0911223344',
      serviceDate: '2026-11-28',
      serviceTime: '14:00',
      addressFormatted: 'Bole Medhanialem, Addis Ababa',
      latitude: 8.995,
      longitude: 38.788,
      subcity: 'Bole',
      landmark: 'Near Edna Mall',
      paymentMethod: 'telebirr',
      paymentReference: 'TB12345678',
      agreedTerms: true,
      consentedData: true,
      confirmedPolicy: true,
      honeypot: ''
    };

    test('Accepts well-formed booking submission', () => {
      const res = BookingSubmissionSchema.safeParse(baseValidBooking);
      assert.strictEqual(res.success, true);
      assert.strictEqual(res.data.phone, '+251911223344', 'Phone number normalized');
    });

    test('Requires couple package to have at least 2 clients', () => {
      const invalidCouple = {
        ...baseValidBooking,
        packageType: 'couple',
        clients: [{ fullName: 'Single Person', age: 30 }]
      };
      const res = BookingSubmissionSchema.safeParse(invalidCouple);
      assert.strictEqual(res.success, false);
      assert.match(res.error.issues[0].message, /Couple Bliss package requires details for both persons/i);
    });

    test('Rejects submission if honeypot is filled by bot', () => {
      const botSubmission = {
        ...baseValidBooking,
        honeypot: 'http://spam-link.example.com'
      };
      const res = BookingSubmissionSchema.safeParse(botSubmission);
      assert.strictEqual(res.success, false);
      assert.match(res.error.issues[0].message, /Spam bot detected/i);
    });
  });
});
