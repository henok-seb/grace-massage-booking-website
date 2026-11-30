/**
 * Grace Touch Massage - Persistent Price & Details Summary Engine
 * Synchronizes sticky desktop summary and collapsible mobile bottom sheet with bilingual i18n
 */

import { bookingState } from './state.js';
import { i18n } from '../i18n.js';

export function initSummaryEngine() {
  bookingState.subscribe(renderSummary);
  renderSummary(bookingState.data);
  setupMobileDrawer();

  if (i18n && typeof i18n.onLanguageChange === 'function') {
    i18n.onLanguageChange(() => {
      renderSummary(bookingState.data);
    });
  }
}

function renderSummary(data) {
  const pkg = data.package;
  const loc = data.location;
  const dt = data.dateTime;
  const clients = data.clients;
  const lang = i18n?.currentLang || 'en';
  const isAm = lang === 'am';

  // Package title localization
  let pkgTitle = pkg.title;
  if (isAm) {
    if (pkg.id === 'couple') pkgTitle = 'ከፕል ብሊስ (ለጥንዶች)';
    else if (pkg.id === 'single') pkgTitle = 'ሲንግል ሃርመኒ (ነጠላ)';
    else if (pkg.title_am) pkgTitle = pkg.title_am;
  }

  // Format Date and Time
  let dateTimeDisplay = isAm ? 'ገና አልተመረጠም' : 'Not selected yet';
  if (dt.date && dt.time) {
    dateTimeDisplay = isAm
      ? `${i18n.formatDate(dt.date, 'am', true)} በ ${dt.time} ሰዓት`
      : `${i18n.formatDate(dt.date, 'en', false)} at ${dt.time} EAT`;
  }

  // Format Address
  let addressDisplay = loc.formattedAddress || (isAm ? 'አድራሻ አልገባም' : 'Not entered yet');
  if (loc.subcity && !addressDisplay.includes(loc.subcity)) {
    addressDisplay = `${loc.subcity}, ${addressDisplay}`;
  }

  // Format Clients
  const clientNames = clients
    .filter((c) => c.fullName)
    .map((c) => `${c.fullName}${c.age ? ` (${c.age})` : ''}`)
    .join(', ');

  // Update DOM Elements
  updateText('.summary-package-name', pkgTitle);
  updateText('.summary-package-duration', isAm ? `${pkg.durationMinutes} ደቂቃ` : `${pkg.durationMinutes} Minutes`);
  updateText('.summary-datetime', dateTimeDisplay);
  updateText('.summary-address', addressDisplay);
  updateText('.summary-clients', clientNames || (isAm ? 'መረጃ በመጠባበቅ ላይ' : 'Details pending'));

  // Math with Currency Formatter
  const subtotalFormatted = i18n.formatCurrency(pkg.price);
  const prepayFormatted = i18n.formatCurrency(pkg.prepaymentAmount);
  const balanceFormatted = i18n.formatCurrency(pkg.remainingBalance);

  updateText('.summary-subtotal', subtotalFormatted);
  updateText('.summary-prepayment', prepayFormatted);
  updateText('.summary-balance', balanceFormatted);

  // Mobile Bottom Bar Preview
  updateText('.mobile-summary-bar-price', prepayFormatted);
  updateText('.mobile-summary-bar-pkg', pkgTitle);

  // Running total in bottom action bar
  const runningTotalEl = document.getElementById('action-bar-running-total');
  if (runningTotalEl) {
    runningTotalEl.textContent = isAm
      ? `ጠቅላላ፡ ${subtotalFormatted} (30% ቅድመ ክፍያ፡ ${prepayFormatted})`
      : `Total: ${subtotalFormatted} (30% deposit: ${prepayFormatted})`;
  }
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
    if (arrow) {
      arrow.textContent = isOpen ? '▼' : '▲';
    }
  });
}
