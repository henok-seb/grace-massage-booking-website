import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BookingSubmissionSchema } from '../../src/utils/validation.js';
import { notificationTemplates } from '../../src/templates/notificationTemplates.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

function getKeys(obj, prefix = '') {
  let keys = [];
  for (const k in obj) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (typeof obj[k] === 'object' && obj[k] !== null && !Array.isArray(obj[k])) {
      keys = keys.concat(getKeys(obj[k], full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

test('Phase 4: Locale Parity between en.json and am.json', () => {
  const enPath = path.join(rootDir, 'locales/en.json');
  const amPath = path.join(rootDir, 'locales/am.json');

  assert.ok(fs.existsSync(enPath), 'locales/en.json must exist');
  assert.ok(fs.existsSync(amPath), 'locales/am.json must exist');

  const en = JSON.parse(fs.readFileSync(enPath, 'utf-8'));
  const am = JSON.parse(fs.readFileSync(amPath, 'utf-8'));

  const enKeys = getKeys(en);
  const amKeys = getKeys(am);

  assert.ok(enKeys.length >= 250, `enKeys must have at least 250 keys (found ${enKeys.length})`);
  assert.equal(enKeys.length, amKeys.length, 'Total key count must match between English and Amharic');

  const enSet = new Set(enKeys);
  const amSet = new Set(amKeys);

  const missingInAm = enKeys.filter(k => !amSet.has(k));
  const missingInEn = amKeys.filter(k => !enSet.has(k));

  assert.deepEqual(missingInAm, [], `Keys missing in am.json: ${missingInAm.join(', ')}`);
  assert.deepEqual(missingInEn, [], `Keys missing in en.json: ${missingInEn.join(', ')}`);

  // Ensure zero empty keys
  for (const k of enKeys) {
    const keys = k.split('.');
    let val = en;
    for (const key of keys) val = val[key];
    assert.ok(val !== '' && val !== null && val !== undefined, `Empty key in en.json: ${k}`);
  }

  for (const k of amKeys) {
    const keys = k.split('.');
    let val = am;
    for (const key of keys) val = val[key];
    assert.ok(val !== '' && val !== null && val !== undefined, `Empty key in am.json: ${k}`);
  }
});

test('Phase 4: Ethiopian calendar conversion astronomical algorithm verification', () => {
  function toEthiopianDate(dateInput) {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return null;

    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const day = d.getDate();

    const a = Math.floor((14 - month) / 12);
    const y = year + 4800 - a;
    const m = month + 12 * a - 3;
    const jdn = day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;

    const ethJdn = jdn - 1723856;
    const ethYear = Math.floor((4 * ethJdn + 3) / 1461);
    const remainder = ethJdn - Math.floor((1461 * ethYear) / 4);
    const ethMonth = Math.floor(remainder / 30) + 1;
    const ethDay = (remainder % 30) + 1;

    return { year: ethYear, month: ethMonth, day: ethDay };
  }

  // Meskerem 1, 2019 (Ethiopian New Year) corresponds to September 11, 2026
  const newYear = toEthiopianDate('2026-09-11T10:00:00Z');
  assert.equal(newYear.year, 2019);
  assert.equal(newYear.month, 1);
  assert.equal(newYear.day, 1);

  // Hidar 21, 2019 corresponds to November 30, 2026
  const hidar21 = toEthiopianDate('2026-11-30T10:00:00Z');
  assert.equal(hidar21.year, 2019);
  assert.equal(hidar21.month, 3);
  assert.equal(hidar21.day, 21);
});

test('Phase 4: Booking submission schema language validation', () => {
  const baseValid = {
    packageType: 'single',
    clients: [{ fullName: 'Bethlehem Tadesse', age: 28 }],
    phone: '+251911234567',
    serviceDate: '2026-12-05',
    serviceTime: '14:30',
    addressFormatted: 'Bole Atlas, Addis Ababa',
    latitude: 9.0108,
    longitude: 38.7613,
    subcity: 'Bole',
    landmark: 'Near Edna Mall',
    paymentMethod: 'telebirr',
    paymentReference: 'TB123456789',
    agreedTerms: true,
    consentedData: true,
    confirmedPolicy: true,
    language: 'am'
  };

  const parsedAm = BookingSubmissionSchema.safeParse(baseValid);
  assert.ok(parsedAm.success, 'am language should be valid in submission');
  assert.equal(parsedAm.data.language, 'am');

  const parsedEn = BookingSubmissionSchema.safeParse({ ...baseValid, language: 'en' });
  assert.ok(parsedEn.success, 'en language should be valid in submission');
  assert.equal(parsedEn.data.language, 'en');

  const parsedDefault = BookingSubmissionSchema.safeParse({ ...baseValid, language: undefined });
  assert.ok(parsedDefault.success, 'language should default to en if missing');
  assert.equal(parsedDefault.data.language, 'en');
});

test('Phase 4: Bilingual notification templates generation', () => {
  const dummyBookingEn = {
    reference: 'GT-2026-99999',
    clientName: 'Sara K.',
    packageTitle: 'Single Harmony',
    durationMinutes: 60,
    serviceDate: '2026-12-05',
    serviceTime: '14:30',
    addressFormatted: 'CMC, Addis Ababa',
    totalPrice: 1500,
    prepaymentAmount: 450,
    remainingBalance: 1050,
    paymentMethod: 'telebirr',
    paymentReference: 'TB123456789',
    language: 'en'
  };

  const dummyBookingAm = {
    ...dummyBookingEn,
    language: 'am'
  };

  // Test English
  const enSubject = notificationTemplates.BOOKING_CREATED.subject(dummyBookingEn);
  const enText = notificationTemplates.BOOKING_CREATED.text(dummyBookingEn);
  assert.ok(enSubject.includes('Booking Request Received'));
  assert.ok(enText.includes('GT-2026-99999'));
  assert.ok(enText.includes('1500 ETB'));

  // Test Amharic
  const amSubject = notificationTemplates.BOOKING_CREATED.subject(dummyBookingAm);
  const amText = notificationTemplates.BOOKING_CREATED.text(dummyBookingAm);
  assert.ok(amSubject.includes('የቀጠሮ ጥያቄዎ ደርሶናል'));
  assert.ok(amText.includes('GT-2026-99999'));
  assert.ok(amText.includes('450 ብር'));

  // Test Payment Verified Amharic
  const verifiedSubject = notificationTemplates.PAYMENT_VERIFIED.subject(dummyBookingAm);
  const verifiedText = notificationTemplates.PAYMENT_VERIFIED.text(dummyBookingAm);
  assert.ok(verifiedSubject.includes('ተረጋግጧል'));
  assert.ok(verifiedText.includes('ቀጠሮዎ በይፋ ተይዟል'));
});
