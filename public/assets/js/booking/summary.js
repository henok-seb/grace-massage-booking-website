/**
 * Grace Touch Massage - Persistent Price & Details Summary Engine
 * Synchronizes sticky desktop summary and collapsible mobile bottom sheet
 */

import { bookingState } from './state.js';

export function initSummaryEngine() {
  bookingState.subscribe(renderSummary);
  renderSummary(bookingState.data);
  setupMobileDrawer();
}

function renderSummary(data) {
  const pkg = data.package;
  const loc = data.location;
  const dt = data.dateTime;
  const clients = data.clients;

  // Format Date and Time
  let dateTimeDisplay = 'Not selected yet';
  if (dt.date && dt.time) {
    try {
      const dateObj = new Date(`${dt.date}T${dt.time}:00`);
      const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
      const formattedDate = dateObj.toLocaleDateString('en-US', options);
      dateTimeDisplay = `${formattedDate} at ${dt.time} EAT`;
    } catch {
      dateTimeDisplay = `${dt.date} at ${dt.time} EAT`;
    }
  }

  // Format Address
  let addressDisplay = loc.formattedAddress || 'Not entered yet';
  if (loc.subcity && !addressDisplay.includes(loc.subcity)) {
    addressDisplay = `${loc.subcity}, ${addressDisplay}`;
  }

  // Format Clients
  const clientNames = clients
    .filter((c) => c.fullName)
    .map((c) => `${c.fullName}${c.age ? ` (${c.age})` : ''}`)
    .join(', ');

  // Update DOM Elements
  updateText('.summary-package-name', pkg.title);
  updateText('.summary-package-duration', `${pkg.durationMinutes} Minutes`);
  updateText('.summary-datetime', dateTimeDisplay);
  updateText('.summary-address', addressDisplay);
  updateText('.summary-clients', clientNames || 'Details pending');

  // Math
  const subtotalFormatted = `${Number(pkg.price).toLocaleString()} ETB`;
  const prepayFormatted = `${Number(pkg.prepaymentAmount).toLocaleString()} ETB`;
  const balanceFormatted = `${Number(pkg.remainingBalance).toLocaleString()} ETB`;

  updateText('.summary-subtotal', subtotalFormatted);
  updateText('.summary-prepayment', prepayFormatted);
  updateText('.summary-balance', balanceFormatted);

  // Mobile Bottom Bar Preview
  updateText('.mobile-summary-bar-price', prepayFormatted);
  updateText('.mobile-summary-bar-pkg', pkg.title);
}

function updateText(selector, text) {
  document.querySelectorAll(selector).forEach((el) => {
    el.textContent = text;
  });
}

function setupMobileDrawer() {
  const trigger = document.getElementById('mobile-summary-trigger');
  const drawer = document.getElementById('mobile-summary-drawer');
  if (!trigger || !drawer) return;

  trigger.addEventListener('click', () => {
    const isOpen = drawer.classList.contains('open');
    drawer.classList.toggle('open', !isOpen);
    const arrow = trigger.querySelector('.summary-arrow');
    if (arrow) arrow.textContent = isOpen ? '▲' : '▼';
  });
}
