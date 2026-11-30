/**
 * Grace Touch Massage - Booking Multi-Step Navigation & Validation Engine
 */

import { bookingState } from './state.js';
import { initLocationEngine } from './map.js';
import { initSummaryEngine } from './summary.js';
import { i18n } from '../i18n.js';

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
  setupMobileBarAndIndicator();
  setupKeyboardScrollIntoView();

  i18n.onLanguageChange(() => {
    renderClientInputFields();
    if (bookingState.data.payment.method) {
      selectPaymentMethod(bookingState.data.payment.method);
    }
    goToStep(bookingState.currentStep);
  });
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

  const isAm = i18n?.currentLang === 'am';
  const isCouple = bookingState.data.package.id === 'couple';
  const clients = bookingState.data.clients;

  const p1Title = isCouple 
    ? (isAm ? 'ሰው 1 (የመጀመሪያ ደንበኛ)' : 'Person 1 (First Client)') 
    : (isAm ? 'የደንበኛ መረጃ' : 'Client Details');
  const p2Title = isAm ? 'ሰው 2 (አጋር / ጓደኛ)' : 'Person 2 (Partner / Companion)';
  const nameLabel = i18n?.t('booking.step2.fullNameLabel', 'Full Name');
  const ageLabel = i18n?.t('booking.step2.ageLabel', 'Age');
  const namePlh = isAm ? 'ለምሳሌ፡ ሰላማዊት በቀለ' : 'e.g. Selamawit Bekele';
  const namePlh2 = isAm ? 'ለምሳሌ፡ ዳዊት ታደሰ' : 'e.g. Dawit Tadesse';

  container.innerHTML = `
    <!-- Client 1 -->
    <div class="client-box">
      <div class="client-box-title">
        <span>👤</span> ${p1Title}
      </div>
      <div class="grid grid-2">
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">${nameLabel} <span class="required">*</span></label>
          <input type="text" class="form-input client-name-input" data-person="0" placeholder="${namePlh}" value="${clients[0]?.fullName || ''}" autocomplete="name" inputmode="text">
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label">${ageLabel} <span class="required">* (18+)</span></label>
          <input type="number" min="18" max="100" class="form-input client-age-input" data-person="0" placeholder="28" value="${clients[0]?.age || ''}" inputmode="numeric" pattern="[0-9]*">
        </div>
      </div>
    </div>

    <!-- Client 2 (Only for Couple Package) -->
    ${isCouple ? `
      <div class="client-box">
        <div class="client-box-title">
          <span>👥</span> ${p2Title}
        </div>
        <div class="grid grid-2">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">${nameLabel} <span class="required">*</span></label>
            <input type="text" class="form-input client-name-input" data-person="1" placeholder="${namePlh2}" value="${clients[1]?.fullName || ''}" autocomplete="name" inputmode="text">
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">${ageLabel} <span class="required">* (18+)</span></label>
            <input type="number" min="18" max="100" class="form-input client-age-input" data-person="1" placeholder="31" value="${clients[1]?.age || ''}" inputmode="numeric" pattern="[0-9]*">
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
  const scroller = document.getElementById('horizontal-date-scroller');
  const badge = document.getElementById('selected-date-badge');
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

  // Populate horizontal date scroller with 14 touch cards
  if (scroller) {
    scroller.innerHTML = '';
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 0; i < 14; i++) {
      const cur = new Date(minDate.getTime() + i * 24 * 60 * 60 * 1000);
      const cY = cur.getFullYear();
      const cM = String(cur.getMonth() + 1).padStart(2, '0');
      const cD = String(cur.getDate()).padStart(2, '0');
      const curIso = `${cY}-${cM}-${cD}`;
      const dayName = dayNames[cur.getDay()];
      const monthName = monthNames[cur.getMonth()];
      const dayNum = cur.getDate();

      const card = document.createElement('div');
      card.className = `date-card ${i === 0 ? 'selected' : ''}`;
      card.setAttribute('data-date', curIso);
      card.setAttribute('role', 'radio');
      card.setAttribute('aria-checked', i === 0 ? 'true' : 'false');
      card.innerHTML = `
        <span class="date-card-weekday">${dayName}</span>
        <span class="date-card-day">${dayNum}</span>
        <span class="date-card-month">${monthName}</span>
      `;

      card.addEventListener('click', () => {
        scroller.querySelectorAll('.date-card').forEach((c) => {
          c.classList.remove('selected');
          c.setAttribute('aria-checked', 'false');
        });
        card.classList.add('selected');
        card.setAttribute('aria-checked', 'true');
        datePicker.value = curIso;
        if (badge) badge.textContent = `${dayName}, ${monthName} ${dayNum}`;
        loadSlotsForDate(curIso);
      });

      scroller.appendChild(card);
    }

    if (badge) {
      const firstDay = dayNames[minDate.getDay()];
      const firstMonth = monthNames[minDate.getMonth()];
      badge.textContent = `${firstDay}, ${firstMonth} ${minDate.getDate()}`;
    }
  }

  datePicker.addEventListener('change', (e) => {
    const selectedVal = e.target.value;
    if (scroller) {
      let matched = false;
      scroller.querySelectorAll('.date-card').forEach((c) => {
        const matches = c.getAttribute('data-date') === selectedVal;
        c.classList.toggle('selected', matches);
        c.setAttribute('aria-checked', matches ? 'true' : 'false');
        if (matches) {
          matched = true;
          c.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
      });
      if (badge && selectedVal) {
        try {
          const [sY, sM, sD] = selectedVal.split('-').map(Number);
          const dObj = new Date(sY, sM - 1, sD);
          badge.textContent = dObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        } catch {
          badge.textContent = selectedVal;
        }
      }
    }
    loadSlotsForDate(selectedVal);
  });

  // Load initial slots
  loadSlotsForDate(minDateStr);
}

async function loadSlotsForDate(dateStr) {
  const slotsContainer = document.getElementById('time-slots-container');
  if (!slotsContainer) return;

  slotsContainer.innerHTML = Array.from({ length: 7 }).map(() => `
    <div class="skeleton skeleton-btn" style="height: 52px; border-radius: var(--radius-md);"></div>
  `).join('');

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

  const isAm = i18n?.currentLang === 'am';
  const info = appConfig?.paymentMethods?.[method] || {
    name: method.toUpperCase(),
    accountHolder: 'Grace Touch Massage',
    accountNumber: method === 'telebirr' ? '0911234567' : '1000456789123',
    instructions: 'Transfer the 30% deposit and paste the reference number below.'
  };

  const instructionsText = (isAm && info.instructionsAm) ? info.instructionsAm : info.instructions;
  const sendToText = isAm ? 'ቅድመ ክፍያውን ወደዚህ ይላኩ፦' : 'Send Prepayment to:';
  const accNameText = i18n.t('booking.step5.accountHolder', 'Account Name');
  const copyBtnText = i18n.t('booking.step5.copyBtn', 'Copy');
  const copiedBtnText = i18n.t('booking.step5.copied', 'Copied!');

  const accountBox = document.getElementById('payment-account-display');
  if (accountBox) {
    accountBox.innerHTML = `
      <div style="font-size: var(--text-sm); color: var(--muted); margin-bottom: 4px;">${sendToText}</div>
      <div class="copy-box">
        <span>${info.name}: <strong>${info.accountNumber}</strong></span>
        <button type="button" class="btn btn-sm btn-secondary" id="copy-account-btn" style="padding: 4px 10px;">${copyBtnText}</button>
      </div>
      <div style="font-size: var(--text-xs); color: var(--text-dark); margin-bottom: 8px;">
        <strong>${accNameText}:</strong> ${info.accountHolder}
      </div>
      <div style="font-size: var(--text-xs); color: var(--muted); line-height: 1.5; white-space: pre-wrap;">
        ${instructionsText}
      </div>
    `;

    const copyBtn = document.getElementById('copy-account-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(info.accountNumber);
        copyBtn.textContent = copiedBtnText;
        setTimeout(() => (copyBtn.textContent = copyBtnText), 2000);
      });
    }
  }

  // Update input placeholder
  const refInput = document.getElementById('payment-ref-input');
  if (refInput) {
    refInput.placeholder = isAm 
      ? 'ለምሳሌ፡ የክፍያ ማረጋገጫ ቁጥር' 
      : (info.referencePlaceholder || 'e.g. Transaction Reference Number');
  }
}

function setupReceiptUpload() {
  const dropzone = document.getElementById('receipt-dropzone');
  const fileInput = document.getElementById('receipt-file-input');
  const preview = document.getElementById('receipt-file-preview');

  if (!dropzone || !fileInput) return;

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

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

  async function handleFile(file) {
    if (file.size > 10 * 1024 * 1024) {
      alert('Receipt file is larger than 10 MB. Please choose a smaller file.');
      return;
    }
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      alert('Only JPG, PNG, WebP, and PDF receipt files are supported.');
      return;
    }

    let processedFile = file;
    let previewUrl = null;

    if (file.type.startsWith('image/')) {
      try {
        processedFile = await compressImage(file);
        previewUrl = URL.createObjectURL(processedFile);
      } catch (err) {
        console.warn('Image compression fallback:', err);
      }
    }

    bookingState.setPayment({ receiptFile: processedFile, receiptFileName: processedFile.name });

    if (preview) {
      preview.innerHTML = `
        <div class="receipt-preview-container">
          ${previewUrl ? `<img src="${previewUrl}" alt="Receipt Preview" class="receipt-thumbnail-preview">` : ''}
          <div class="receipt-meta-line">
            <span>✓ ${processedFile.name} (${(processedFile.size / 1024).toFixed(0)} KB)</span>
            <button type="button" class="receipt-remove-btn" id="receipt-remove-btn">Remove</button>
          </div>
        </div>
      `;

      const removeBtn = document.getElementById('receipt-remove-btn');
      if (removeBtn) {
        removeBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          bookingState.setPayment({ receiptFile: null, receiptFileName: '' });
          preview.innerHTML = '';
          fileInput.value = '';
          if (previewUrl) URL.revokeObjectURL(previewUrl);
        });
      }
    }
  }

  function compressImage(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 1200;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob((blob) => {
            if (blob && blob.size < file.size) {
              const compName = file.name.replace(/\.[^.]+$/, '.jpg');
              resolve(new File([blob], compName, { type: 'image/jpeg' }));
            } else {
              resolve(file);
            }
          }, 'image/jpeg', 0.82);
        };
        img.onerror = () => resolve(file);
        img.src = e.target.result;
      };
      reader.onerror = () => resolve(file);
      reader.readAsDataURL(file);
    });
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
        formData.append('language', i18n?.currentLang || 'en');

        if (d.payment.receiptFile) {
          formData.append('receiptFile', d.payment.receiptFile);
        }

        const res = await fetch('/api/bookings', {
          method: 'POST',
          body: formData
        });

        const json = await res.json();
        if (!res.ok) {
          const transError = json.code ? i18n.t(`errors.${json.code}`, json.error) : (json.error || i18n.t('errors.ERR_VALIDATION_FAILED'));
          throw new Error(transError);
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
  const isAm = i18n?.currentLang === 'am';

  // Package Review
  const pkgVal = document.getElementById('review-package-val');
  if (pkgVal) {
    const pkgTitle = isAm && d.package.titleAm ? d.package.titleAm : d.package.title;
    pkgVal.textContent = `${pkgTitle} (${d.package.durationMinutes} mins) - ${i18n.formatCurrency(d.package.price)}`;
  }

  // Clients Review
  const clientVal = document.getElementById('review-clients-val');
  if (clientVal) {
    const personPrefix = isAm ? 'ሰው' : 'Person';
    const yrsText = isAm ? 'ዓመት' : 'yrs';
    clientVal.textContent = d.clients
      .map((c, i) => `${personPrefix} ${i + 1}: ${c.fullName} (${c.age} ${yrsText})`)
      .join(' | ');
  }

  // Contact Review
  const contactVal = document.getElementById('review-contact-val');
  if (contactVal) {
    const phoneLabel = isAm ? 'ስልክ' : 'Phone';
    const emailLabel = isAm ? 'ኢሜይል' : 'Email';
    contactVal.textContent = `${phoneLabel}: ${d.contact.normalizedPhone || d.contact.phone}${d.contact.email ? ` | ${emailLabel}: ${d.contact.email}` : ''}`;
  }

  // Schedule Review
  const scheduleVal = document.getElementById('review-schedule-val');
  if (scheduleVal) {
    const leadVerified = isAm ? '(የ24 ሰዓት ቅድመ ማሳወቂያ ተረጋግጧል)' : '(Lead time verified)';
    scheduleVal.textContent = `${d.dateTime.date} at ${d.dateTime.time} EAT ${leadVerified}`;
  }

  // Location Review
  const locVal = document.getElementById('review-location-val');
  if (locVal) {
    const kmText = isAm ? 'ኪ.ሜ ከከተማ መሃል' : 'km from center';
    locVal.textContent = `${d.location.subcity}, ${d.location.formattedAddress} (${d.location.distanceKm} ${kmText})`;
  }

  // Payment Review
  const payVal = document.getElementById('review-payment-val');
  if (payVal) {
    const methodLabel = isAm ? 'የክፍያ ዘዴ' : 'Method';
    const refLabel = isAm ? 'ማረጋገጫ' : 'Ref';
    const prepayLabel = isAm ? 'የቅድመ ክፍያ ተቀማጭ (30%)' : 'Prepayment (30%)';
    payVal.textContent = `${methodLabel}: ${d.payment.method.toUpperCase()} | ${refLabel}: ${d.payment.referenceNumber} | ${prepayLabel}: ${i18n.formatCurrency(d.package.prepaymentAmount)}`;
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

function setupMobileBarAndIndicator() {
  const nextBtn = document.getElementById('mobile-action-next');
  const backBtn = document.getElementById('mobile-action-back');
  const detailsToggle = document.getElementById('action-bar-details-toggle');
  const detailsDrawer = document.getElementById('action-bar-drawer');

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (bookingState.currentStep === 6) {
        const confirmBtn = document.getElementById('confirm-booking-btn');
        if (confirmBtn) confirmBtn.click();
      } else {
        if (validateCurrentStep(bookingState.currentStep)) {
          goToStep(bookingState.currentStep + 1);
        }
      }
    });
  }

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      goToStep(bookingState.currentStep - 1);
    });
  }

  if (detailsToggle && detailsDrawer) {
    detailsToggle.addEventListener('click', () => {
      const isOpen = detailsDrawer.style.display !== 'none';
      detailsDrawer.style.display = isOpen ? 'none' : 'block';
      detailsToggle.setAttribute('aria-expanded', !isOpen);
      const chevron = detailsToggle.querySelector('.details-chevron');
      if (chevron) chevron.textContent = isOpen ? '▲' : '▼';
    });
  }

  // Mobile Top Step Summary Banner Toggle
  const summaryToggle = document.getElementById('mobile-step-summary-toggle');
  const summaryContent = document.getElementById('mobile-step-summary-content');
  const summaryToggleText = document.getElementById('mobile-summary-toggle-text');
  if (summaryToggle && summaryContent) {
    summaryToggle.addEventListener('click', () => {
      const isOpen = summaryContent.style.display !== 'none';
      summaryContent.style.display = isOpen ? 'none' : 'block';
      summaryToggle.setAttribute('aria-expanded', !isOpen);
      if (summaryToggleText) {
        summaryToggleText.textContent = isOpen ? 'Summary ▼' : 'Close ▲';
      }
    });
  }

  // Location confirm button
  const confirmLocBtn = document.getElementById('confirm-map-location-btn');
  if (confirmLocBtn) {
    confirmLocBtn.addEventListener('click', () => {
      const loc = bookingState.data.location;
      if (loc.isWithinServiceArea) {
        confirmLocBtn.innerHTML = '<span>✓</span> Location Confirmed at Pin';
        confirmLocBtn.classList.remove('btn-secondary');
        confirmLocBtn.classList.add('btn-primary');
        setTimeout(() => {
          confirmLocBtn.innerHTML = '<span>✓</span> Confirm This Pin Location';
          confirmLocBtn.classList.remove('btn-primary');
          confirmLocBtn.classList.add('btn-secondary');
        }, 2500);
      } else {
        alert('Selected location is outside the 15km service radius. Please choose a pin within Addis Ababa.');
      }
    });
  }
}

function setupKeyboardScrollIntoView() {
  const formCard = document.querySelector('.booking-form-card');
  if (!formCard) return;

  formCard.addEventListener('focusin', (e) => {
    const target = e.target;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
      setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    }
  });
}

export function goToStep(stepNumber) {
  if (stepNumber < 1 || stepNumber > 6) return;

  bookingState.currentStep = stepNumber;

  // Update Stepper UI (Desktop)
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

  // Update Mobile Compact Step Indicator
  const isAm = i18n?.currentLang === 'am';
  const stepTitles = isAm ? [
    'የአገልግሎት ምርጫ',
    'የደንበኛ መረጃ',
    'ቀን እና ሰዓት',
    'አድራሻዎ',
    'ቅድመ ክፍያ',
    'ክለሳ እና ማረጋገጫ'
  ] : [
    'Choose Experience',
    'Client Details',
    'Date & Time',
    'Your Location',
    'Prepayment',
    'Review & Confirm'
  ];
  const mobileCount = document.getElementById('mobile-step-count');
  const mobileTitle = document.getElementById('mobile-step-title');
  const mobileFill = document.getElementById('mobile-step-progress-fill');

  if (mobileCount) mobileCount.textContent = isAm ? `ደረጃ ${stepNumber} ከ 6` : `Step ${stepNumber} of 6`;
  if (mobileTitle) mobileTitle.textContent = stepTitles[stepNumber - 1] || '';
  if (mobileFill) mobileFill.style.width = `${(stepNumber / 6) * 100}%`;

  // Update Mobile Bottom Action Bar Buttons
  const mobileNext = document.getElementById('mobile-action-next');
  const mobileBack = document.getElementById('mobile-action-back');

  if (mobileNext) {
    const nextLabels = isAm ? [
      'ወደ ደንበኛ መረጃ ቀጥል →',
      'ወደ ቀጠሮ ሰዓት ቀጥል →',
      'ወደ አድራሻ ቀጥል →',
      'ወደ ቅድመ ክፍያ ቀጥል →',
      'ማጠቃለያውን ይገምግሙ →',
      'ቀጠሮውን አረጋግጥ እና አስገባ →'
    ] : [
      'Continue to Details →',
      'Continue to Schedule →',
      'Continue to Location →',
      'Continue to Prepayment →',
      'Review Summary →',
      'Confirm & Submit Booking →'
    ];
    mobileNext.textContent = nextLabels[stepNumber - 1] || (isAm ? 'ቀጥል →' : 'Continue →');
    if (stepNumber === 1) {
      mobileNext.classList.add('full-width');
    } else {
      mobileNext.classList.remove('full-width');
    }
  }

  if (mobileBack) {
    mobileBack.textContent = isAm ? '← ተመለስ' : '← Back';
    mobileBack.style.display = stepNumber === 1 ? 'none' : 'block';
  }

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
      showError(i18n.t('errors.ERR_VALIDATION_FAILED', 'Please select a massage package to continue.'));
      return false;
    }
    return true;
  }

  if (step === 2) {
    const clients = bookingState.data.clients;
    for (let i = 0; i < clients.length; i++) {
      const c = clients[i];
      if (!c.fullName || c.fullName.length < 2) {
        showError(i18n.currentLang === 'am' ? `እባክዎ ለሰው ${i + 1} ሙሉ ስም ያስገቡ።` : `Please enter a full name for Person ${i + 1}.`);
        return false;
      }
      if (!c.age || c.age < 18) {
        showError(i18n.t('errors.ERR_UNDER_18', 'All clients receiving massage treatments must be 18 years of age or older.'));
        return false;
      }
    }

    const rawPhone = bookingState.data.contact.phone;
    const normalized = normalizeEthiopianPhone(rawPhone);
    if (!normalized) {
      showError(i18n.t('errors.ERR_INVALID_PHONE', 'Please enter a valid Ethiopian phone number (e.g. 09XXXXXXXX, 07XXXXXXXX, or +251...).'));
      return false;
    }
    bookingState.data.contact.normalizedPhone = normalized;
    return true;
  }

  if (step === 3) {
    if (!bookingState.data.dateTime.date) {
      showError(i18n.currentLang === 'am' ? 'እባክዎ የቀጠሮ ቀን ይምረጡ።' : 'Please choose an appointment date.');
      return false;
    }
    if (!bookingState.data.dateTime.time) {
      showError(i18n.currentLang === 'am' ? 'እባክዎ የሚመችዎትን የቀጠሮ ሰዓት ይምረጡ።' : 'Please select an available appointment time slot.');
      return false;
    }
    return true;
  }

  if (step === 4) {
    const loc = bookingState.data.location;
    if (!loc.formattedAddress || loc.formattedAddress.length < 3) {
      showError(i18n.currentLang === 'am' ? 'እባክዎ የመኖሪያ አድራሻዎን ወይም ሰፈርዎን ያስገቡ።' : 'Please provide your home address or residential neighborhood.');
      return false;
    }
    if (!loc.subcity) {
      showError(i18n.currentLang === 'am' ? 'እባክዎ በአዲስ አበባ ውስጥ ክፍለ ከተማዎን ይምረጡ።' : 'Please select your sub-city in Addis Ababa.');
      return false;
    }
    if (!loc.isWithinServiceArea) {
      showError(i18n.t('errors.ERR_OUTSIDE_SERVICE_AREA', 'Selected location is outside our 15 km service area from central Addis Ababa.'));
      return false;
    }
    return true;
  }

  if (step === 5) {
    const pay = bookingState.data.payment;
    if (!pay.method) {
      showError(i18n.currentLang === 'am' ? 'እባክዎ የቅድመ ክፍያ ዘዴ ይምረጡ (ቴሌብር፣ ንግድ ባንክ ወይም አቢሲኒያ)።' : 'Please choose a prepayment method (Telebirr, CBE, or BOA).');
      return false;
    }
    if (!pay.referenceNumber || pay.referenceNumber.length < 6) {
      showError(i18n.currentLang === 'am' ? 'እባክዎ 30% ቅድመ ክፍያውን ከፈጸሙ በኋላ የግብይት ማረጋገጫ ቁጥሩን ያስገቡ።' : 'Please enter your transaction reference number after completing the 30% prepayment.');
      return false;
    }
    return true;
  }

  if (step === 6) {
    const c = bookingState.data.consent;
    if (!c.agreedTerms || !c.consentedData || !c.confirmedPolicy) {
      showError(i18n.t('errors.ERR_TERMS_REQUIRED', 'Please agree to all policy and safety checkboxes before confirming your booking.'));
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
