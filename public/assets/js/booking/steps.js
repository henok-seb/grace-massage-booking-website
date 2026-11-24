/**
 * Grace Touch Massage - Booking Multi-Step Navigation & Validation Engine
 */

import { bookingState } from './state.js';
import { initLocationEngine } from './map.js';
import { initSummaryEngine } from './summary.js';

let appConfig = null;

export async function initBookingFlow() {
  await loadConfig();
  initSummaryEngine();
  initLocationEngine(appConfig?.googleMapsApiKey);
  setupPackageSelection();
  setupDynamicClientInputs();
  setupDateTimeStep();
  setupPaymentMethodStep();
  setupReviewStep();
  setupStepNavigation();
  handleUrlPreselection();
}

/**
 * Fetch Public Business Configuration
 */
async function loadConfig() {
  try {
    const res = await fetch('/api/config/public');
    if (res.ok) {
      appConfig = await res.json();
      bookingState.config = appConfig;
    }
  } catch (err) {
    console.warn('Failed to fetch public config, using built-in defaults:', err);
  }
}

/**
 * Handle ?package=single or ?package=couple in URL
 */
function handleUrlPreselection() {
  const params = new URLSearchParams(window.location.search);
  const pkgParam = params.get('package');
  if (pkgParam === 'couple' || pkgParam === 'single') {
    selectPackageById(pkgParam);
  }
}

/**
 * Step 1: Package Selection
 */
function setupPackageSelection() {
  const packageCards = document.querySelectorAll('.package-select-card');

  packageCards.forEach((card) => {
    card.addEventListener('click', () => {
      const pkgId = card.getAttribute('data-package-id');
      selectPackageById(pkgId);
    });
  });
}

function selectPackageById(pkgId) {
  const cards = document.querySelectorAll('.package-select-card');
  cards.forEach((c) => {
    c.classList.toggle('selected', c.getAttribute('data-package-id') === pkgId);
  });

  const pkgData = appConfig?.packages?.find((p) => p.id === pkgId) || {
    id: pkgId,
    title: pkgId === 'couple' ? 'Couple Bliss' : 'Single Harmony',
    price: pkgId === 'couple' ? 2800 : 1500,
    durationMinutes: 60
  };

  bookingState.setPackage(pkgData);
  renderClientInputFields();
}

/**
 * Step 2: Client Details & Ethiopian Phone Normalization
 */
function setupDynamicClientInputs() {
  renderClientInputFields();

  const phoneInput = document.getElementById('phone-input');
  const emailInput = document.getElementById('email-input');
  const notesInput = document.getElementById('notes-input');

  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      const raw = e.target.value.trim();
      const normalized = normalizeEthiopianPhone(raw);
      bookingState.setContact({ phone: raw, normalizedPhone: normalized });
    });
  }

  if (emailInput) {
    emailInput.addEventListener('input', (e) => {
      bookingState.setContact({ email: e.target.value.trim() });
    });
  }

  if (notesInput) {
    notesInput.addEventListener('input', (e) => {
      bookingState.setContact({ specialNotes: e.target.value.trim() });
    });
  }
}

function renderClientInputFields() {
  const container = document.getElementById('clients-dynamic-container');
  if (!container) return;

  const isCouple = bookingState.data.package.id === 'couple';
  const clients = bookingState.data.clients;

  container.innerHTML = `
    <!-- Client 1 -->
    <div class="client-box">
      <div class="client-box-title">
        <span>👤</span> ${isCouple ? 'Person 1 (First Client)' : 'Client Details'}
      </div>
      <div class="grid grid-2">
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">Full Name <span class="required">*</span></label>
          <input type="text" class="form-input client-name-input" data-person="0" placeholder="e.g. Selamawit Bekele" value="${clients[0]?.fullName || ''}">
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">Age <span class="required">* (18+)</span></label>
          <input type="number" min="18" max="100" class="form-input client-age-input" data-person="0" placeholder="e.g. 28" value="${clients[0]?.age || ''}">
        </div>
      </div>
    </div>

    <!-- Client 2 (Only for Couple Package) -->
    ${isCouple ? `
      <div class="client-box">
        <div class="client-box-title">
          <span>👥</span> Person 2 (Partner / Companion)
        </div>
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Full Name <span class="required">*</span></label>
            <input type="text" class="form-input client-name-input" data-person="1" placeholder="e.g. Dawit Tadesse" value="${clients[1]?.fullName || ''}">
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Age <span class="required">* (18+)</span></label>
            <input type="number" min="18" max="100" class="form-input client-age-input" data-person="1" placeholder="e.g. 31" value="${clients[1]?.age || ''}">
          </div>
        </div>
      </div>
    ` : ''}
  `;

  // Attach input listeners
  container.querySelectorAll('.client-name-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.getAttribute('data-person'), 10);
      const updated = [...bookingState.data.clients];
      if (!updated[idx]) updated[idx] = { fullName: '', age: '' };
      updated[idx].fullName = e.target.value.trim();
      bookingState.setClients(updated);
    });
  });

  container.querySelectorAll('.client-age-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      const idx = parseInt(e.target.getAttribute('data-person'), 10);
      const updated = [...bookingState.data.clients];
      if (!updated[idx]) updated[idx] = { fullName: '', age: '' };
      updated[idx].age = e.target.value ? parseInt(e.target.value, 10) : '';
      bookingState.setClients(updated);
    });
  });
}

/**
 * Normalize Ethiopian Phone Number
 * Accepted formats: 09XXXXXXXX, 07XXXXXXXX, +2519XXXXXXXX, +2517XXXXXXXX, 2519XXXXXXXX
 * Output format: +2519XXXXXXXX or +2517XXXXXXXX
 */
export function normalizeEthiopianPhone(phone) {
  if (!phone) return null;
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');

  if (/^0[79]\d{8}$/.test(cleaned)) {
    return '+251' + cleaned.substring(1);
  }
  if (/^251[79]\d{8}$/.test(cleaned)) {
    return '+' + cleaned;
  }
  if (/^\+251[79]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^[79]\d{8}$/.test(cleaned)) {
    return '+251' + cleaned;
  }
  return null;
}

/**
 * Step 3: Date & Time Slot Engine (24-Hour Lead Time in EAT)
 */
function setupDateTimeStep() {
  const datePicker = document.getElementById('date-picker-input');
  if (!datePicker) return;

  // Calculate earliest bookable date (Current time + 24 hours in EAT UTC+3)
  const now = new Date();
  const eatOffsetMs = 3 * 60 * 60 * 1000;
  const nowEat = new Date(now.getTime() + (now.getTimezoneOffset() * 60000) + eatOffsetMs);
  const minDate = new Date(nowEat.getTime() + 24 * 60 * 60 * 1000);

  const yyyy = minDate.getFullYear();
  const mm = String(minDate.getMonth() + 1).padStart(2, '0');
  const dd = String(minDate.getDate()).padStart(2, '0');
  const minDateStr = `${yyyy}-${mm}-${dd}`;

  datePicker.setAttribute('min', minDateStr);
  datePicker.value = minDateStr;

  datePicker.addEventListener('change', (e) => {
    loadSlotsForDate(e.target.value);
  });

  // Load initial slots
  loadSlotsForDate(minDateStr);
}

async function loadSlotsForDate(dateStr) {
  const slotsContainer = document.getElementById('time-slots-container');
  if (!slotsContainer) return;

  slotsContainer.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: var(--muted); font-size: var(--text-sm);">Loading available appointments in EAT...</div>`;

  const defaultSlots = [
    '08:30', '10:00', '11:30', '13:00', '14:30', '16:00', '17:00'
  ];

  try {
    const res = await fetch(`/api/availability?date=${dateStr}`);
    let slots = defaultSlots;
    if (res.ok) {
      const data = await res.json();
      if (data.availableSlots) slots = data.availableSlots;
    }
    renderTimeSlots(dateStr, slots);
  } catch {
    renderTimeSlots(dateStr, defaultSlots);
  }
}

function renderTimeSlots(dateStr, slots) {
  const slotsContainer = document.getElementById('time-slots-container');
  if (!slotsContainer) return;

  if (slots.length === 0) {
    slotsContainer.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; color: var(--error-text); font-size: var(--text-sm);">No appointments available for this date. Please select another day.</div>`;
    return;
  }

  slotsContainer.innerHTML = slots.map((time) => `
    <button type="button" class="slot-btn" data-time="${time}">
      ${time} EAT
    </button>
  `).join('');

  slotsContainer.querySelectorAll('.slot-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      slotsContainer.querySelectorAll('.slot-btn').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
      const time = btn.getAttribute('data-time');
      bookingState.setDateTime(dateStr, time);
    });
  });
}

/**
 * Step 5: Payment Methods & Reference Input
 */
function setupPaymentMethodStep() {
  const methodCards = document.querySelectorAll('.payment-method-card');

  methodCards.forEach((card) => {
    card.addEventListener('click', () => {
      const method = card.getAttribute('data-method');
      selectPaymentMethod(method);
    });
  });

  const refInput = document.getElementById('payment-ref-input');
  if (refInput) {
    refInput.addEventListener('input', (e) => {
      bookingState.setPayment({ referenceNumber: e.target.value.trim() });
    });
  }

  // Receipt Drag and Drop
  setupReceiptUpload();

  // Initial payment method
  selectPaymentMethod('telebirr');
}

function selectPaymentMethod(method) {
  document.querySelectorAll('.payment-method-card').forEach((c) => {
    c.classList.toggle('selected', c.getAttribute('data-method') === method);
  });

  bookingState.setPayment({ method });

  const info = appConfig?.paymentMethods?.[method] || {
    name: method.toUpperCase(),
    accountHolder: 'Grace Touch Massage',
    accountNumber: method === 'telebirr' ? '0911234567' : '1000456789123',
    instructions: 'Transfer the 30% deposit and paste the reference number below.'
  };

  const accountBox = document.getElementById('payment-account-display');
  if (accountBox) {
    accountBox.innerHTML = `
      <div style="font-size: var(--text-sm); color: var(--muted); margin-bottom: 4px;">Send Prepayment to:</div>
      <div class="copy-box">
        <span>${info.name}: <strong>${info.accountNumber}</strong></span>
        <button type="button" class="btn btn-sm btn-secondary" id="copy-account-btn" style="padding: 4px 10px;">Copy</button>
      </div>
      <div style="font-size: var(--text-xs); color: var(--text-dark); margin-bottom: 8px;">
        <strong>Account Name:</strong> ${info.accountHolder}
      </div>
      <div style="font-size: var(--text-xs); color: var(--muted); line-height: 1.5; white-space: pre-wrap;">
        ${info.instructions}
      </div>
    `;

    const copyBtn = document.getElementById('copy-account-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(info.accountNumber);
        copyBtn.textContent = 'Copied!';
        setTimeout(() => (copyBtn.textContent = 'Copy'), 2000);
      });
    }
  }

  // Update input placeholder
  const refInput = document.getElementById('payment-ref-input');
  if (refInput) {
    refInput.placeholder = info.referencePlaceholder || 'e.g. Transaction Reference Number';
  }
}

function setupReceiptUpload() {
  const dropzone = document.getElementById('receipt-dropzone');
  const fileInput = document.getElementById('receipt-file-input');
  const preview = document.getElementById('receipt-file-preview');

  if (!dropzone || !fileInput) return;

  dropzone.addEventListener('click', () => fileInput.click());

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      handleFile(fileInput.files[0]);
    }
  });

  function handleFile(file) {
    // Validate size (max 5 MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Receipt file exceeds the 5 MB limit. Please select a smaller file.');
      return;
    }
    // Validate type
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      alert('Only JPG, PNG, and PDF receipt files are supported.');
      return;
    }

    bookingState.setPayment({ receiptFile: file, receiptFileName: file.name });
    if (preview) {
      preview.innerHTML = `
        <div class="file-preview-pill">
          <span>📄</span>
          <span>${file.name} (${(file.size / 1024).toFixed(0)} KB)</span>
        </div>
      `;
    }
  }
}

/**
 * Step 6: Review Step Summary & Edit Handlers
 */
function setupReviewStep() {
  const termsCb = document.getElementById('agree-terms-cb');
  const consentCb = document.getElementById('agree-data-cb');
  const policyCb = document.getElementById('agree-policy-cb');

  if (termsCb) {
    termsCb.addEventListener('change', (e) => {
      bookingState.setConsent({ agreedTerms: e.target.checked });
    });
  }

  if (consentCb) {
    consentCb.addEventListener('change', (e) => {
      bookingState.setConsent({ consentedData: e.target.checked });
    });
  }

  if (policyCb) {
    policyCb.addEventListener('change', (e) => {
      bookingState.setConsent({ confirmedPolicy: e.target.checked });
    });
  }

  // Confirm and Submit Booking Button Handler
  const confirmBtn = document.getElementById('confirm-booking-btn');
  if (confirmBtn) {
    confirmBtn.addEventListener('click', async () => {
      if (!validateCurrentStep(6)) return;

      confirmBtn.classList.add('btn-loading');
      confirmBtn.disabled = true;
      clearStepErrors();

      try {
        const formData = new FormData();
        const d = bookingState.data;

        formData.append('packageType', d.package.id);
        formData.append('clients', JSON.stringify(d.clients));
        formData.append('phone', d.contact.normalizedPhone || d.contact.phone);
        formData.append('email', d.contact.email || '');
        formData.append('specialNotes', d.contact.specialNotes || '');
        formData.append('serviceDate', d.dateTime.date);
        formData.append('serviceTime', d.dateTime.time);
        formData.append('addressFormatted', d.location.formattedAddress);
        formData.append('latitude', d.location.latitude);
        formData.append('longitude', d.location.longitude);
        formData.append('subcity', d.location.subcity);
        formData.append('buildingDetails', d.location.building || '');
        formData.append('landmark', d.location.landmark || '');
        formData.append('floorApartment', d.location.floor || '');
        formData.append('paymentMethod', d.payment.method);
        formData.append('paymentReference', d.payment.referenceNumber);
        formData.append('agreedTerms', 'true');
        formData.append('consentedData', 'true');
        formData.append('confirmedPolicy', 'true');
        formData.append('honeypot', document.getElementById('website_url')?.value || '');

        if (d.payment.receiptFile) {
          formData.append('receiptFile', d.payment.receiptFile);
        }

        const res = await fetch('/api/bookings', {
          method: 'POST',
          body: formData
        });

        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Failed to submit booking. Please verify all details.');
        }

        // Redirect to Confirmation Page with booking reference
        window.location.href = `/confirmation?ref=${encodeURIComponent(json.reference)}`;
      } catch (err) {
        confirmBtn.classList.remove('btn-loading');
        confirmBtn.disabled = false;
        showError(err.message);
      }
    });
  }
}

function renderReviewSummary() {
  const d = bookingState.data;

  // Package Review
  const pkgVal = document.getElementById('review-package-val');
  if (pkgVal) pkgVal.textContent = `${d.package.title} (${d.package.durationMinutes} mins) - ${d.package.price.toLocaleString()} ETB`;

  // Clients Review
  const clientVal = document.getElementById('review-clients-val');
  if (clientVal) {
    clientVal.textContent = d.clients
      .map((c, i) => `Person ${i + 1}: ${c.fullName} (${c.age} yrs)`)
      .join(' | ');
  }

  // Contact Review
  const contactVal = document.getElementById('review-contact-val');
  if (contactVal) {
    contactVal.textContent = `Phone: ${d.contact.normalizedPhone || d.contact.phone}${d.contact.email ? ` | Email: ${d.contact.email}` : ''}`;
  }

  // Schedule Review
  const scheduleVal = document.getElementById('review-schedule-val');
  if (scheduleVal) {
    scheduleVal.textContent = `${d.dateTime.date} at ${d.dateTime.time} EAT (Lead time verified)`;
  }

  // Location Review
  const locVal = document.getElementById('review-location-val');
  if (locVal) {
    locVal.textContent = `${d.location.subcity}, ${d.location.formattedAddress} (${d.location.distanceKm} km from center)`;
  }

  // Payment Review
  const payVal = document.getElementById('review-payment-val');
  if (payVal) {
    payVal.textContent = `Method: ${d.payment.method.toUpperCase()} | Ref: ${d.payment.referenceNumber} | Prepayment: ${d.package.prepaymentAmount.toLocaleString()} ETB (30%)`;
  }
}

/**
 * Step Navigation (Next / Previous buttons)
 */
function setupStepNavigation() {
  document.querySelectorAll('.btn-next-step').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (validateCurrentStep(bookingState.currentStep)) {
        goToStep(bookingState.currentStep + 1);
      }
    });
  });

  document.querySelectorAll('.btn-prev-step').forEach((btn) => {
    btn.addEventListener('click', () => {
      goToStep(bookingState.currentStep - 1);
    });
  });

  // Edit buttons in Review Step
  document.querySelectorAll('[data-goto-step]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const targetStep = parseInt(e.currentTarget.getAttribute('data-goto-step'), 10);
      goToStep(targetStep);
    });
  });
}

export function goToStep(stepNumber) {
  if (stepNumber < 1 || stepNumber > 6) return;

  bookingState.currentStep = stepNumber;

  // Update Stepper UI
  document.querySelectorAll('.step-item').forEach((item, index) => {
    const stepIdx = index + 1;
    item.classList.remove('active', 'completed', 'pending');
    if (stepIdx < stepNumber) {
      item.classList.add('completed');
    } else if (stepIdx === stepNumber) {
      item.classList.add('active');
    } else {
      item.classList.add('pending');
    }
  });

  // Update Form Panels
  document.querySelectorAll('.form-step-panel').forEach((panel) => {
    const panelStep = parseInt(panel.getAttribute('data-step'), 10);
    panel.classList.toggle('active', panelStep === stepNumber);
  });

  if (stepNumber === 6) {
    renderReviewSummary();
  }

  // Scroll smooth to booking form card top
  const formCard = document.querySelector('.booking-form-card');
  if (formCard) {
    formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/**
 * Step Validations
 */
export function validateCurrentStep(step) {
  clearStepErrors();

  if (step === 1) {
    if (!bookingState.data.package.id) {
      showError('Please select a massage package to continue.');
      return false;
    }
    return true;
  }

  if (step === 2) {
    const clients = bookingState.data.clients;
    for (let i = 0; i < clients.length; i++) {
      const c = clients[i];
      if (!c.fullName || c.fullName.length < 2) {
        showError(`Please enter a full name for Person ${i + 1}.`);
        return false;
      }
      if (!c.age || c.age < 18) {
        showError(`All clients receiving massage treatments must be 18 years of age or older. Person ${i + 1} does not meet this requirement.`);
        return false;
      }
    }

    const rawPhone = bookingState.data.contact.phone;
    const normalized = normalizeEthiopianPhone(rawPhone);
    if (!normalized) {
      showError('Please enter a valid Ethiopian phone number (e.g. 09XXXXXXXX, 07XXXXXXXX, or +251...).');
      return false;
    }
    bookingState.data.contact.normalizedPhone = normalized;
    return true;
  }

  if (step === 3) {
    if (!bookingState.data.dateTime.date) {
      showError('Please choose an appointment date.');
      return false;
    }
    if (!bookingState.data.dateTime.time) {
      showError('Please select an available appointment time slot.');
      return false;
    }
    return true;
  }

  if (step === 4) {
    const loc = bookingState.data.location;
    if (!loc.formattedAddress || loc.formattedAddress.length < 3) {
      showError('Please provide your home address or residential neighborhood.');
      return false;
    }
    if (!loc.subcity) {
      showError('Please select your sub-city in Addis Ababa.');
      return false;
    }
    if (!loc.isWithinServiceArea) {
      showError(`Selected location is outside our 15 km service area from central Addis Ababa (${loc.distanceKm} km away). In-home service cannot be scheduled here.`);
      return false;
    }
    return true;
  }

  if (step === 5) {
    const pay = bookingState.data.payment;
    if (!pay.method) {
      showError('Please choose a prepayment method (Telebirr, CBE, or BOA).');
      return false;
    }
    if (!pay.referenceNumber || pay.referenceNumber.length < 6) {
      showError('Please enter your transaction reference number after completing the 30% prepayment.');
      return false;
    }
    return true;
  }

  if (step === 6) {
    const c = bookingState.data.consent;
    if (!c.agreedTerms || !c.consentedData || !c.confirmedPolicy) {
      showError('Please agree to all policy and safety checkboxes before confirming your booking.');
      return false;
    }
    return true;
  }

  return true;
}

function showError(msg) {
  const errorBox = document.getElementById('step-error-box');
  if (errorBox) {
    errorBox.textContent = msg;
    errorBox.style.display = 'block';
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else {
    alert(msg);
  }
}

function clearStepErrors() {
  const errorBox = document.getElementById('step-error-box');
  if (errorBox) {
    errorBox.textContent = '';
    errorBox.style.display = 'none';
  }
}

// Auto-run when DOM ready in browser environment
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBookingFlow);
  } else {
    initBookingFlow();
  }
}
