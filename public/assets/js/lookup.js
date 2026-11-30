/**
 * Grace Touch Massage - Booking Lookup & Self-Service Cancellation Engine
 */

import { i18n } from './i18n.js';

document.addEventListener('DOMContentLoaded', () => {
  initLookupPage();
  i18n.onLanguageChange(() => {
    if (currentLoadedBooking) {
      renderLookupBooking(currentLoadedBooking);
    }
  });
});

let currentLoadedBooking = null;

function initLookupPage() {
  const form = document.getElementById('lookup-form');
  const refInput = document.getElementById('lookup-ref-input');
  const phoneInput = document.getElementById('lookup-phone-input');

  // Check URL parameters (e.g., /lookup?ref=GT-2026-00001&phone=0911234567)
  const params = new URLSearchParams(window.location.search);
  const urlRef = params.get('ref');
  const urlPhone = params.get('phone');

  if (urlRef) refInput.value = urlRef.trim();
  if (urlPhone) phoneInput.value = urlPhone.trim();

  if (urlRef && urlPhone) {
    executeLookup(urlRef.trim(), urlPhone.trim());
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ref = refInput.value.trim();
      const phone = phoneInput.value.trim();
      if (!ref || !phone) {
        showLookupAlert(i18n.t('errors.ERR_VALIDATION_FAILED', 'Please enter both your Booking Reference and Phone Number.'), 'error');
        return;
      }
      executeLookup(ref, phone);
    });
  }

  setupCancelModalActions();
}

async function executeLookup(reference, phone) {
  const submitBtn = document.getElementById('lookup-submit-btn');
  const resultsContainer = document.getElementById('lookup-results-container');
  hideLookupAlert();

  if (submitBtn) {
    submitBtn.classList.add('btn-loading');
    submitBtn.disabled = true;
  }

  if (resultsContainer) {
    resultsContainer.style.display = 'block';
    resultsContainer.innerHTML = `
      <div class="card" style="box-shadow: var(--shadow-sm); padding: var(--space-6);">
        <div class="skeleton skeleton-text heading" style="width: 45%; margin-bottom: var(--space-4);"></div>
        <div class="skeleton skeleton-text" style="width: 70%; margin-bottom: var(--space-3);"></div>
        <div class="skeleton skeleton-text" style="width: 55%; margin-bottom: var(--space-6);"></div>
        <div class="skeleton skeleton-card" style="height: 120px;"></div>
      </div>
    `;
  }

  try {
    const res = await fetch('/api/bookings/lookup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference, phone })
    });

    const data = await res.json();
    if (!res.ok) {
      const errorMsg = data.code ? i18n.t('errors.' + data.code, data.error) : (data.error || i18n.t('lookup.notFound'));
      throw new Error(errorMsg);
    }

    currentLoadedBooking = data.booking;
    renderLookupBooking(data.booking);
  } catch (err) {
    if (resultsContainer) resultsContainer.innerHTML = '';
    showLookupAlert(err.message, 'error');
  } finally {
    if (submitBtn) {
      submitBtn.classList.remove('btn-loading');
      submitBtn.disabled = false;
    }
  }
}

function renderLookupBooking(b) {
  const container = document.getElementById('lookup-results-container');
  if (!container) return;

  const statusConfig = {
    PENDING_PAYMENT_VERIFICATION: { class: 'badge-pending' },
    CONFIRMED: { class: 'badge-confirmed' },
    COMPLETED: { class: 'badge-completed' },
    PAYMENT_REJECTED: { class: 'badge-rejected' },
    CANCELLED_REFUND_DUE: { class: 'badge-refund-due' },
    CANCELLED_REFUNDED: { class: 'badge-refunded' },
    NO_SHOW: { class: 'badge-noshow' }
  };

  const statusStyle = statusConfig[b.status] || { class: 'badge-pending' };
  const localizedStatusLabel = i18n.t(`status.${b.status}`, b.status);

  let dateFormatted = b.serviceDate;
  try {
    dateFormatted = i18n.formatDateWithEthiopian(b.serviceDate);
  } catch {
    dateFormatted = b.serviceDate;
  }

  const canCancel = b.cancellationEligibility?.eligibleForRefund && ['PENDING_PAYMENT_VERIFICATION', 'CONFIRMED'].includes(b.status);

  const packageTitle = i18n.currentLang === 'am' && b.packageTitleAm ? b.packageTitleAm : b.packageTitle;
  const clientsLabel = i18n.currentLang === 'am' ? 'ደንበኞች' : 'Clients';
  const yearsOldText = i18n.currentLang === 'am' ? 'ዓመት' : 'yrs';
  const noneText = i18n.currentLang === 'am' ? 'የለም' : 'None';
  const bookingRefLabel = i18n.t('confirmation.refLabel', 'Booking Reference');
  const serviceDetailsTitle = i18n.t('confirmation.appointmentDetailsTitle', '🌿 Service Details');
  const destDetailsTitle = i18n.t('booking.step4.title', '📍 Destination Details');
  const packageLabel = i18n.t('confirmation.serviceLabel', 'Package');
  const dateTimeLabel = i18n.t('confirmation.dateLabel', 'Date & Time');
  const addressLabel = i18n.t('confirmation.addressLabel', 'Address');
  const subcityLabel = i18n.t('booking.step4.subcityLabel', 'Sub-City');
  const landmarkLabel = i18n.t('booking.step4.landmarkLabel', 'Nearest Landmark');
  const totalPriceLabel = i18n.t('confirmation.totalPrice', 'Total Package Amount');
  const depositPaidLabel = i18n.t('confirmation.depositPaid', '30% Prepayment Deposit');
  const balanceDueLabel = i18n.t('confirmation.balanceDue', 'Remaining Balance');
  const paymentMethodLabel = i18n.t('confirmation.paymentMethod', 'Payment Method');
  const transRefLabel = i18n.t('confirmation.transactionRef', 'Transaction Ref');
  const downloadIcsBtnText = i18n.t('confirmation.downloadIcsBtn', '📅 Download Calendar (.ics)');
  const cancelBtnText = i18n.t('confirmation.cancelBookingBtn', 'Cancel Appointment');

  container.innerHTML = `
    <div class="card" style="box-shadow: var(--shadow-md); animation: fadeIn 0.3s ease;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-light); padding-bottom: var(--space-4); margin-bottom: var(--space-6); flex-wrap: wrap; gap: var(--space-3);">
        <div>
          <span style="font-size: var(--text-xs); color: var(--muted); text-transform: uppercase;">${bookingRefLabel}</span>
          <h3 style="margin: 0; color: var(--pink-800); font-family: monospace; font-size: var(--text-2xl);">${b.reference}</h3>
        </div>
        <div>
          <span class="badge ${statusStyle.class}" style="font-size: var(--text-sm); padding: 8px 16px;">
            ● ${localizedStatusLabel}
          </span>
        </div>
      </div>

      <!-- Grid Details -->
      <div class="grid grid-2" style="margin-bottom: var(--space-6);">
        <div style="background-color: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-md); padding: var(--space-4);">
          <h4 style="font-size: var(--text-base); color: var(--pink-700); margin-bottom: 8px;">${serviceDetailsTitle}</h4>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>${packageLabel}:</strong> ${packageTitle} (${b.durationMinutes} mins)</p>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>${dateTimeLabel}:</strong> ${dateFormatted} at ${b.serviceTime} EAT</p>
          <p style="margin: 0; font-size: var(--text-sm);"><strong>${clientsLabel}:</strong> ${b.clients.map((c) => `${c.full_name} (${c.age} ${yearsOldText})`).join(', ')}</p>
        </div>

        <div style="background-color: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-md); padding: var(--space-4);">
          <h4 style="font-size: var(--text-base); color: var(--pink-700); margin-bottom: 8px;">${destDetailsTitle}</h4>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>${addressLabel}:</strong> ${b.addressFormatted}</p>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>${subcityLabel}:</strong> ${b.subcity}</p>
          <p style="margin: 0; font-size: var(--text-sm);"><strong>${landmarkLabel}:</strong> ${b.landmark || noneText}</p>
        </div>
      </div>

      <!-- Financial Status -->
      <div style="border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-4); margin-bottom: var(--space-6);">
        <div style="display: flex; justify-content: space-between; font-size: var(--text-sm); margin-bottom: 4px;">
          <span>${totalPriceLabel}:</span>
          <strong>${i18n.formatCurrency(b.totalPrice)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: var(--text-sm); color: var(--pink-700); font-weight: 700; margin-bottom: 4px;">
          <span>${depositPaidLabel}:</span>
          <span>${i18n.formatCurrency(b.prepaymentAmount)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: var(--text-sm); color: var(--muted); margin-bottom: 4px;">
          <span>${balanceDueLabel}:</span>
          <span>${i18n.formatCurrency(b.remainingBalance)}</span>
        </div>
        <div style="font-size: var(--text-xs); color: var(--muted); border-top: 1px dashed var(--border-light); padding-top: 6px; margin-top: 4px;">
          ${paymentMethodLabel}: <strong>${b.paymentMethod.toUpperCase()}</strong> &bull; ${transRefLabel}: <strong>${b.paymentReference}</strong>
        </div>
      </div>

      <!-- Actions & Cancellation Policy Box -->
      <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-light); padding-top: var(--space-5); flex-wrap: wrap; gap: var(--space-3);">
        <a href="/api/bookings/${encodeURIComponent(b.reference)}/calendar" class="btn btn-secondary btn-sm" download>
          ${downloadIcsBtnText}
        </a>

        <div>
          ${canCancel ? `
            <button type="button" class="btn btn-outline btn-sm" id="lookup-cancel-btn" style="color: var(--error-text); border-color: var(--error-border);">
              ${cancelBtnText}
            </button>
          ` : `
            <span style="font-size: var(--text-xs); color: var(--muted);">
              ${b.cancellationEligibility?.policyMessage || i18n.t('cancellationModal.expiredGracePeriod', 'Cancellation period ended.')}
            </span>
          `}
        </div>
      </div>
    </div>
  `;

  // Attach cancel modal event
  const cancelBtn = document.getElementById('lookup-cancel-btn');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      const modal = document.getElementById('lookup-cancel-modal');
      if (modal) modal.classList.add('open');
    });
  }
}

function setupCancelModalActions() {
  const modal = document.getElementById('lookup-cancel-modal');
  const confirmBtn = document.getElementById('confirm-cancel-lookup-btn');
  const reasonInput = document.getElementById('cancel-lookup-reason');

  if (confirmBtn) {
    confirmBtn.addEventListener('click', async () => {
      if (!currentLoadedBooking) return;

      confirmBtn.classList.add('btn-loading');
      confirmBtn.disabled = true;

      try {
        const res = await fetch('/api/bookings/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reference: currentLoadedBooking.reference,
            phone: currentLoadedBooking.phone,
            reason: reasonInput ? reasonInput.value.trim() : ''
          })
        });

        const data = await res.json();
        if (!res.ok) {
          const errText = data.code ? i18n.t('errors.' + data.code, data.error) : (data.error || 'Failed to cancel appointment.');
          throw new Error(errText);
        }

        if (modal) modal.classList.remove('open');
        showLookupAlert(i18n.t('confirmation.cancelledNotice', 'Your cancellation has been processed. Your prepayment will be returned by our administration team.'), 'success');
        
        // Reload details
        executeLookup(currentLoadedBooking.reference, currentLoadedBooking.phone);
      } catch (err) {
        showLookupAlert(err.message, 'error');
      } finally {
        confirmBtn.classList.remove('btn-loading');
        confirmBtn.disabled = false;
      }
    });
  }
}

function showLookupAlert(msg, type = 'error') {
  const box = document.getElementById('lookup-alert-box');
  if (box) {
    box.className = `alert alert-${type}`;
    box.textContent = msg;
    box.style.display = 'block';
  } else {
    alert(msg);
  }
}

function hideLookupAlert() {
  const box = document.getElementById('lookup-alert-box');
  if (box) box.style.display = 'none';
}

function showLookupAlert(msg, type = 'error') {
  const box = document.getElementById('lookup-alert-box');
  if (box) {
    box.className = `alert alert-${type}`;
    box.textContent = msg;
    box.style.display = 'block';
  } else {
    alert(msg);
  }
}

function hideLookupAlert() {
  const box = document.getElementById('lookup-alert-box');
  if (box) box.style.display = 'none';
}
