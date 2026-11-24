/**
 * Grace Touch Massage - Location & Geofence Service Unit Tests
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { calculateHaversineDistance, validateServiceArea } from '../../src/services/locationService.js';
import config from '../../config/default.js';

describe('Location & Service Geofence Tests', () => {
  const baseLat = 9.0108; // Meskel Square center
  const baseLng = 38.7613;

  test('Haversine distance from Meskel Square to Bole Medhanialem is within ~4-5 km', () => {
    const boleLat = 8.9950;
    const boleLng = 38.7880;
    const dist = calculateHaversineDistance(baseLat, baseLng, boleLat, boleLng);

    assert.ok(dist >= 3.0 && dist <= 5.0, `Expected distance ~4km, got ${dist.toFixed(2)} km`);
  });

  test('Validates locations within the 15 km service radius', () => {
    // Kazanchis (~1.5 km)
    const res1 = validateServiceArea(9.0150, 38.7650, 'Kirkos');
    assert.strictEqual(res1.valid, true);

    // Sarbet / Old Airport (~4 km)
    const res2 = validateServiceArea(8.9900, 38.7300, 'Nifas Silk-Lafto');
    assert.strictEqual(res2.valid, true);
  });

  test('Rejects locations outside the 15 km service radius', () => {
    // Bishoftu / Debre Zeit (~40 km away)
    const bishoftuLat = 8.7500;
    const bishoftuLng = 38.9800;
    const res = validateServiceArea(bishoftuLat, bishoftuLng);

    assert.strictEqual(res.valid, false);
    assert.match(res.reason, /operating radius is limited to 15 km/i);
    assert.ok(res.distanceKm > 15);
  });
});
