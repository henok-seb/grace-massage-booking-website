/**
 * Grace Touch Massage - Location & Google Maps Engine
 * Integrates Google Maps, Places Autocomplete, Geocoding, and Geofence Verification
 * Includes an interactive Addis Ababa fallback simulator if Google Maps API key is not yet set.
 */

import { bookingState } from './state.js';

const ADDIS_CENTER = { lat: 9.0108, lng: 38.7613, name: 'Meskel Square, Addis Ababa' };
const MAX_RADIUS_KM = 15;

const DISTRICT_PRESETS = [
  { name: 'Bole (Atlas / Medhanialem)', lat: 8.9950, lng: 38.7880, subcity: 'Bole' },
  { name: 'Kirkos (Kazanchis / Meskel Sq)', lat: 9.0150, lng: 38.7660, subcity: 'Kirkos' },
  { name: 'Yeka (Megnagna / CMC)', lat: 9.0280, lng: 38.8020, subcity: 'Yeka' },
  { name: 'Old Airport / Sarbet', lat: 8.9880, lng: 38.7350, subcity: 'Nifas Silk-Lafto' },
  { name: 'Arada (Piassa / 4 Kilo)', lat: 9.0350, lng: 38.7550, subcity: 'Arada' },
  { name: 'Lideta (Mexico / Balcha)', lat: 9.0080, lng: 38.7420, subcity: 'Lideta' },
  { name: 'Gullele / Shiromeda', lat: 9.0600, lng: 38.7600, subcity: 'Gullele' },
  { name: 'Gerji / Jackros', lat: 9.0020, lng: 38.8250, subcity: 'Bole' },
  { name: 'Summit / Safari', lat: 9.0190, lng: 38.8550, subcity: 'Bole' }
];

let map = null;
let marker = null;
let serviceCircle = null;

export function initLocationEngine(googleApiKey) {
  const mapElement = document.getElementById('booking-map');
  if (!mapElement) return;

  if (googleApiKey && typeof window.google !== 'undefined' && window.google.maps) {
    initRealGoogleMap(mapElement);
  } else if (googleApiKey) {
    loadGoogleMapsScript(googleApiKey, () => initRealGoogleMap(mapElement));
  } else {
    initFallbackSimulator(mapElement);
  }

  setupLocationInputs();
  setupGeolocationButton();
}

function loadGoogleMapsScript(apiKey, callback) {
  const existingScript = document.getElementById('google-maps-script');
  if (existingScript) return;

  const script = document.createElement('script');
  script.id = 'google-maps-script';
  script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&callback=__gtMapLoaded`;
  script.async = true;
  script.defer = true;

  window.__gtMapLoaded = () => {
    callback();
  };

  script.onerror = () => {
    console.warn('Google Maps script failed to load. Falling back to district simulator.');
    const mapElement = document.getElementById('booking-map');
    if (mapElement) initFallbackSimulator(mapElement);
  };

  document.head.appendChild(script);
}

function initRealGoogleMap(mapElement) {
  const centerPos = { lat: bookingState.data.location.latitude, lng: bookingState.data.location.longitude };

  map = new window.google.maps.Map(mapElement, {
    center: centerPos,
    zoom: 13,
    streetViewControl: false,
    mapTypeControl: false,
    fullscreenControl: false,
    styles: [
      { featureType: 'poi', stylers: [{ visibility: 'simplified' }] }
    ]
  });

  marker = new window.google.maps.Marker({
    position: centerPos,
    map: map,
    draggable: true,
    title: 'Your Massage Destination'
  });

  serviceCircle = new window.google.maps.Circle({
    map: map,
    center: { lat: ADDIS_CENTER.lat, lng: ADDIS_CENTER.lng },
    radius: MAX_RADIUS_KM * 1000,
    fillColor: '#E75480',
    fillOpacity: 0.1,
    strokeColor: '#E75480',
    strokeWeight: 1.5
  });

  marker.addListener('dragend', (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    updateLocationCoords(lat, lng, true);
  });

  // Places Autocomplete
  const searchInput = document.getElementById('address-search-input');
  if (searchInput && window.google.maps.places) {
    const autocomplete = new window.google.maps.places.Autocomplete(searchInput, {
      componentRestrictions: { country: 'et' },
      fields: ['formatted_address', 'geometry', 'name']
    });

    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace();
      if (!place.geometry || !place.geometry.location) return;

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      map.setCenter({ lat, lng });
      map.setZoom(15);
      marker.setPosition({ lat, lng });

      const address = place.formatted_address || place.name || '';
      searchInput.value = address;
      updateLocationCoords(lat, lng, false, address);
    });
  }
}

function initFallbackSimulator(mapElement) {
  mapElement.innerHTML = `
    <div class="map-fallback-overlay">
      <div style="font-size: 2rem; margin-bottom: 8px;">📍</div>
      <h4 style="margin-bottom: 4px; color: var(--pink-700);">Addis Ababa Service Area Simulator</h4>
      <p style="font-size: var(--text-xs); color: var(--muted); max-width: 380px; margin-bottom: 12px;">
        Select your residential district or click to verify in-home service coverage (within 15 km).
      </p>
      <div class="form-group" style="margin-bottom: 8px; width: 100%; max-width: 320px;">
        <select id="district-preset-select" class="form-select" style="font-size: var(--text-sm);">
          <option value="">-- Choose Addis Ababa Neighborhood --</option>
          ${DISTRICT_PRESETS.map((d, i) => `
            <option value="${i}" ${d.subcity === 'Bole' && i === 0 ? 'selected' : ''}>
              ${d.name}
            </option>
          `).join('')}
        </select>
      </div>
      <div id="simulated-coords" style="font-size: 11px; color: var(--muted); font-family: monospace;">
        Coords: 8.9950° N, 38.7880° E &bull; 4.2 km from Center
      </div>
    </div>
  `;

  const select = document.getElementById('district-preset-select');
  if (select) {
    select.addEventListener('change', (e) => {
      const idx = e.target.value;
      if (idx !== '') {
        const item = DISTRICT_PRESETS[idx];
        const searchInput = document.getElementById('address-search-input');
        if (searchInput) searchInput.value = item.name + ', Addis Ababa';
        
        const subcitySelect = document.getElementById('subcity-select');
        if (subcitySelect) subcitySelect.value = item.subcity;

        updateLocationCoords(item.lat, item.lng, false, item.name + ', Addis Ababa');
        
        const coordsEl = document.getElementById('simulated-coords');
        if (coordsEl) {
          const dist = calculateHaversineDistance(ADDIS_CENTER.lat, ADDIS_CENTER.lng, item.lat, item.lng);
          coordsEl.textContent = `Coords: ${item.lat.toFixed(4)}° N, ${item.lng.toFixed(4)}° E • ${dist.toFixed(1)} km from Center`;
        }
      }
    });
  }

  // Initial trigger with default Bole
  updateLocationCoords(8.9950, 38.7880, false, 'Bole Atlas, Addis Ababa');
}

function setupLocationInputs() {
  const searchInput = document.getElementById('address-search-input');
  const subcitySelect = document.getElementById('subcity-select');
  const buildingInput = document.getElementById('building-input');
  const landmarkInput = document.getElementById('landmark-input');
  const floorInput = document.getElementById('floor-input');

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      bookingState.setLocation({ formattedAddress: e.target.value });
    });
  }

  if (subcitySelect) {
    subcitySelect.addEventListener('change', (e) => {
      bookingState.setLocation({ subcity: e.target.value });
    });
  }

  if (buildingInput) {
    buildingInput.addEventListener('input', (e) => {
      bookingState.setLocation({ building: e.target.value });
    });
  }

  if (landmarkInput) {
    landmarkInput.addEventListener('input', (e) => {
      bookingState.setLocation({ landmark: e.target.value });
    });
  }

  if (floorInput) {
    floorInput.addEventListener('input', (e) => {
      bookingState.setLocation({ floor: e.target.value });
    });
  }
}

function setupGeolocationButton() {
  const geoBtn = document.getElementById('use-current-location-btn');
  if (!geoBtn) return;

  geoBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    geoBtn.classList.add('btn-loading');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        geoBtn.classList.remove('btn-loading');
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        if (map && marker) {
          map.setCenter({ lat, lng });
          marker.setPosition({ lat, lng });
        }

        const addressInput = document.getElementById('address-search-input');
        const simulatedAddress = `Current GPS Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        if (addressInput && !addressInput.value) {
          addressInput.value = simulatedAddress;
        }

        updateLocationCoords(lat, lng, false, addressInput ? addressInput.value : simulatedAddress);
      },
      (err) => {
        geoBtn.classList.remove('btn-loading');
        console.warn('Geolocation error:', err.message);
        alert('Could not retrieve your location. Please type your address or select your neighborhood.');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  });
}

export function updateLocationCoords(lat, lng, shouldReverseGeocode = false, optionalAddress = '') {
  const distance = calculateHaversineDistance(ADDIS_CENTER.lat, ADDIS_CENTER.lng, lat, lng);
  const isValid = distance <= MAX_RADIUS_KM;

  const badge = document.getElementById('service-area-badge');
  if (badge) {
    if (isValid) {
      badge.className = 'service-area-badge valid';
      badge.innerHTML = `
        <span class="icon">✓</span>
        <span><strong>Location Covered:</strong> ${distance.toFixed(1)} km from Addis Ababa center. Eligible for in-home service.</span>
      `;
    } else {
      badge.className = 'service-area-badge invalid';
      badge.innerHTML = `
        <span class="icon">⚠️</span>
        <span><strong>Outside Service Radius:</strong> Selected pin is ${distance.toFixed(1)} km away (maximum operating radius is ${MAX_RADIUS_KM} km).</span>
      `;
    }
  }

  const updates = {
    latitude: lat,
    longitude: lng,
    distanceKm: Math.round(distance * 10) / 10,
    isWithinServiceArea: isValid
  };

  if (optionalAddress) {
    updates.formattedAddress = optionalAddress;
  }

  bookingState.setLocation(updates);
}

/**
 * Great-circle distance between two coordinates in kilometers (Haversine formula)
 */
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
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
