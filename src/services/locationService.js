/**
 * Grace Touch Massage - Location & Geofencing Service
 * Validates Addis Ababa service perimeter and sub-city boundaries
 */

import config from '../../config/default.js';

const BASE_CENTER = config.serviceArea.center || { lat: 9.0108, lng: 38.7613 };
const MAX_RADIUS_KM = config.serviceArea.radiusKm || 15;
const ALLOWED_SUBCITIES = config.serviceArea.allowedSubcities || [
  'Bole', 'Kirkos', 'Yeka', 'Arada', 'Lideta', 'Nifas Silk-Lafto',
  'Kolfe Keranio', 'Gullele', 'Addis Ketema', 'Akaki Kality'
];

/**
 * Validate that given coordinates and sub-city are within operating area
 * @param {number} lat Latitude
 * @param {number} lng Longitude
 * @param {string} subcity Sub-city name
 * @returns {{ valid: boolean, distanceKm: number, reason?: string }}
 */
export function validateServiceArea(lat, lng, subcity) {
  const distance = calculateHaversineDistance(BASE_CENTER.lat, BASE_CENTER.lng, lat, lng);
  const roundedDist = Math.round(distance * 10) / 10;

  if (distance > MAX_RADIUS_KM) {
    return {
      valid: false,
      distanceKm: roundedDist,
      reason: `Location is ${roundedDist} km from Addis Ababa center. Our in-home operating radius is limited to ${MAX_RADIUS_KM} km.`
    };
  }

  // Check subcity if provided
  if (subcity) {
    const normalizedSubcity = subcity.trim().toLowerCase();
    const isAllowed = ALLOWED_SUBCITIES.some(
      (s) => s.toLowerCase() === normalizedSubcity || normalizedSubcity.includes(s.toLowerCase())
    );

    if (!isAllowed) {
      return {
        valid: false,
        distanceKm: roundedDist,
        reason: `Sub-city "${subcity}" is outside our designated Addis Ababa service zones.`
      };
    }
  }

  return {
    valid: true,
    distanceKm: roundedDist
  };
}

/**
 * Haversine formula to compute great-circle distance between two points in km
 */
export function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg) {
  return (deg * Math.PI) / 180;
}
