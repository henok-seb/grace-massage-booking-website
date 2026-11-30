/**
 * Grace Touch Massage - Booking Confirmation Page Engine
 * Loads booking summary, live status badge, calendar download, and cancellation trigger
 * Fully bilingual (English & Amharic) with live reactivity
 */

import { i18n } from './i18n.js';

let currentBooking = null;

document.addEventListener('DOMContentLoaded', () => {
  loadConfirmationData();

  if (i18n && typeof i18n.onLanguageChange === 'function') {
    i18n.onLanguageChange(() => {
      if (currentBooking) {
        renderConfirmationDetails(currentBooking);
      }
    });
  }
});

async function loadConfirmationData() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');

  const container = document.getElementById('confirmation-content');
  if (!container) return;

  if (!ref) {
    const isAm = i18n?.currentLang === 'am';
    container.innerHTML = `
      <div class="alert alert-error" style="max-width: 600px; margin: 40px auto; text-align: center;">
        <h3>${isAm ? 'የቀጠሮ መለያ ቁጥር አልቀረበም' : 'No Booking Reference Provided'}</h3>
        <p>${isAm ? 'እባክዎ የቀጠሮ መለያ ቁጥርዎን ያስገቡ ወይም የቀጠሮ መፈለጊያውን ይጠቀሙ።' : 'Please enter your booking reference or use our lookup tool to find your appointment.'}</p>
        <a href="/lookup" class="btn btn-primary" style="margin-top: 16px;">${isAm ? 'ቀጠሮዬን ፈልግ' : 'Find My Booking'}</a>
      </div>
    `;
    return;
  }

  try {
    const res = await fetch(`/api/bookings/${encodeURIComponent(ref)}`);
    if (!res.ok) {
      throw new Error(i18n?.t ? i18n.t('errors.ERR_BOOKING_NOT_FOUND') : 'Booking not found. Please verify the reference number.');
    }

    const { booking } = await res.json();
    currentBooking = booking;
    renderConfirmationDetails(booking);
  } catch (err) {
    const isAm = i18n?.currentLang === 'am';
    container.innerHTML = `
      <div class="alert alert-error" style="max-width: 600px; margin: 40px auto; text-align: center;">
        <h3>${isAm ? 'ቀጠሮውን ማግኘት አልተቻለም' : 'Unable to Retrieve Booking'}</h3>
        <p>${err.message}</p>
        <a href="/lookup" class="btn btn-secondary" style="margin-top: 16px;">${isAm ? 'ወደ ቀጠሮ መፈለጊያ' : 'Go to Booking Lookup'}</a>
      </div>
    `;
  }
}

function renderConfirmationDetails(b) {
  const container = document.getElementById('confirmation-content');
  if (!container) return;

  const lang = i18n?.currentLang || 'en';
  const isAm = lang === 'am';

  // Status Badge Class & Text
  const statusClasses = {
    PENDING_PAYMENT_VERIFICATION: 'badge-pending',
    CONFIRMED: 'badge-confirmed',
    COMPLETED: 'badge-completed',
    PAYMENT_REJECTED: 'badge-rejected',
    CANCELLED_REFUND_DUE: 'badge-refund-due',
    CANCELLED_REFUNDED: 'badge-refunded',
    NO_SHOW: 'badge-noshow'
  };

  const statusDescriptions = {
    PENDING_PAYMENT_VERIFICATION: i18n.t('confirmation.pendingNotice'),
    CONFIRMED: i18n.t('confirmation.confirmedNotice'),
    COMPLETED: isAm ? 'ይህ ክፍለ ጊዜ ተጠናቋል። ግሬስ ታችን ስለመረጡ እናመሰግናለን!' : 'This session has been delivered. Thank you for choosing Grace Touch!',
    PAYMENT_REJECTED: i18n.t('confirmation.rejectedNotice'),
    CANCELLED_REFUND_DUE: i18n.t('confirmation.cancelledNotice'),
    CANCELLED_REFUNDED: isAm ? 'የከፈሉት የ30% ቅድመ ክፍያ ተመላሽ ተደርጓል።' : 'Your prepayment deposit has been refunded.',
    NO_SHOW: isAm ? 'ባለሙያዋ በደረሰችበት ወቅት ደንበኛው አልተገኘም።' : 'The client was unavailable upon therapist arrival.'
  };

  const statusLabel = i18n.t(`status.${b.status}`, b.status);
  const statusClass = statusClasses[b.status] || 'badge-pending';
  const statusDesc = statusDescriptions[b.status] || '';

  // Localized Date & Time
  const dateFormatted = i18n.formatDate(b.serviceDate, lang, true);
  const timeFormatted = isAm ? `${b.serviceTime} ሰዓት` : `${b.serviceTime} EAT`;

  const isEligibleCancel = b.cancellationEligibility?.eligibleForRefund && ['PENDING_PAYMENT_VERIFICATION', 'CONFIRMED'].includes(b.status);

  // Localize Package Title
  let pkgTitle = b.packageTitle;
  if (isAm) {
    if (b.packageType === 'couple' || b.packageTitle.toLowerCase().includes('couple')) {
      pkgTitle = 'ከፕል ብሊስ (ለጥንዶች)';
    } else if (b.packageType === 'single' || b.packageTitle.toLowerCase().includes('single')) {
      pkgTitle = 'ሲንግል ሃርመኒ (ነጠላ)';
    }
  }

  container.innerHTML = `
    <div class="confirmation-card card" style="max-width: 820px; margin: 0 auto var(--space-12);">
      <!-- Top Celebration Banner -->
      <div style="text-align: center; padding-bottom: var(--space-6); border-bottom: 1px solid var(--border-light); margin-bottom: var(--space-6);">
        <div class="success-checkmark-wrapper" aria-hidden="true">
          <svg class="checkmark-svg" viewBox="0 0 52 52">
            <circle class="checkmark-circle" cx="26" cy="26" r="24" fill="none"/>
            <path class="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
          </svg>
        </div>
        <h2 style="font-size: var(--text-3xl); color: var(--text-dark); margin-bottom: var(--space-2);">
          ${i18n.t('confirmation.title')}
        </h2>
        <p style="color: var(--muted); font-size: var(--text-base); margin-bottom: var(--space-4);">
          ${i18n.t('confirmation.subtitle')}
        </p>

        <!-- Reference & Status Badges -->
        <div style="display: flex; align-items: center; justify-content: center; gap: var(--space-3); flex-wrap: wrap;">
          <div style="background: var(--pink-50); border: 1px dashed var(--pink-300); padding: 8px 18px; border-radius: var(--radius-full); font-weight: 700; font-family: monospace; font-size: var(--text-lg); color: var(--pink-800);">
            ${i18n.t('confirmation.refLabel')}: <span class="confirmation-ref">${b.reference}</span>
          </div>
          <span class="badge ${statusClass}" style="font-size: var(--text-sm); padding: 8px 16px;">
            ● ${statusLabel}
          </span>
        </div>
      </div>

      <!-- Status Explanation Notice -->
      <div class="alert alert-info" style="margin-bottom: var(--space-6);">
        <span>ℹ️</span>
        <div>
          <strong>${i18n.t('confirmation.noticeTitle')}:</strong>
          <p style="margin: 0; font-size: var(--text-xs); color: var(--text);">${statusDesc}</p>
        </div>
      </div>

      <!-- Appointment Details Grid -->
      <div class="grid grid-2" style="margin-bottom: var(--space-6);">
        <!-- Column 1: Service & Schedule -->
        <div style="background-color: #FFFDFE; border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-5);">
          <h4 style="color: var(--pink-700); font-size: var(--text-base); margin-bottom: var(--space-3); border-bottom: 1px solid var(--pink-100); padding-bottom: 6px;">
            🌿 ${i18n.t('confirmation.appointmentDetailsTitle')}
          </h4>
          <div class="review-data-grid" style="grid-template-columns: 1fr; gap: var(--space-3);">
            <div>
              <span class="review-label">${i18n.t('confirmation.serviceLabel')}</span>
              <div class="review-val">${pkgTitle} (${b.durationMinutes} ${isAm ? 'ደቂቃ' : 'Minutes'})</div>
            </div>
            <div>
              <span class="review-label">${i18n.t('confirmation.dateLabel')}</span>
              <div class="review-val">${dateFormatted} ${timeFormatted}</div>
            </div>
            <div>
              <span class="review-label">${isAm ? 'አገልግሎት ተቀባዮች' : 'Persons Receiving Massage'}</span>
              <div class="review-val">
                ${b.clients.map((c) => `${c.full_name} (${c.age} ${isAm ? 'ዓመት' : 'yrs'})`).join(', ')}
              </div>
            </div>
          </div>
        </div>

        <!-- Column 2: Location & Destination -->
        <div style="background-color: #FFFDFE; border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-5);">
          <h4 style="color: var(--pink-700); font-size: var(--text-base); margin-bottom: var(--space-3); border-bottom: 1px solid var(--pink-100); padding-bottom: 6px;">
            📍 ${isAm ? 'የአገልግሎት አድራሻ' : 'In-Home Destination'}
          </h4>
          <div class="review-data-grid" style="grid-template-columns: 1fr; gap: var(--space-3);">
            <div>
              <span class="review-label">${i18n.t('confirmation.addressLabel')}</span>
              <div class="review-val">${b.addressFormatted}</div>
            </div>
            <div>
              <span class="review-label">${isAm ? 'ክፍለ-ከተማ እና ታዋቂ ቦታ' : 'Sub-City & Landmark'}</span>
              <div class="review-val">${b.subcity} &bull; ${b.landmark || (isAm ? 'አልተጠቀሰም' : 'None provided')}</div>
            </div>
            <div>
              <span class="review-label">${isAm ? 'የደንበኛ ስልክ' : 'Client Contact Phone'}</span>
              <div class="review-val">${b.phone}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Financial Recap -->
      <div style="background-color: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-md); padding: var(--space-5); margin-bottom: var(--space-6);">
        <h4 style="color: var(--pink-800); font-size: var(--text-base); margin-bottom: var(--space-3);">
          💳 ${i18n.t('confirmation.paymentDetailsTitle')}
        </h4>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: var(--text-sm);">
          <span>${i18n.t('confirmation.totalPrice')}:</span>
          <strong>${i18n.formatCurrency(b.totalPrice)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: var(--text-sm); color: var(--pink-700); font-weight: 700;">
          <span>${i18n.t('confirmation.depositPaid')}:</span>
          <span>${i18n.formatCurrency(b.prepaymentAmount)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: var(--text-sm); color: var(--muted);">
          <span>${i18n.t('confirmation.balanceDue')}:</span>
          <span>${i18n.formatCurrency(b.remainingBalance)}</span>
        </div>
        <div style="font-size: var(--text-xs); color: var(--muted); border-top: 1px dashed var(--pink-300); padding-top: 6px;">
          ${i18n.t('confirmation.paymentMethod')}: <strong>${b.paymentMethod.toUpperCase()}</strong> &bull; ${i18n.t('confirmation.transactionRef')}: <strong>${b.paymentReference}</strong> ${b.hasReceipt ? (isAm ? '&bull; ደረሰኝ፡ ተያይዟል' : '&bull; Receipt: Attached') : ''}
        </div>
      </div>

      <!-- Quick Action Buttons -->
      <div style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; padding-top: var(--space-4); border-top: 1px solid var(--border-light);">
        <div style="display: flex; gap: var(--space-3); flex-wrap: wrap;">
          <a href="/api/bookings/${encodeURIComponent(b.reference)}/calendar" class="btn btn-secondary btn-sm" download>
            ${i18n.t('confirmation.downloadIcsBtn')}
          </a>
          <a href="/lookup?ref=${encodeURIComponent(b.reference)}&phone=${encodeURIComponent(b.phone)}" class="btn btn-outline btn-sm">
            🔍 ${isAm ? 'ቀጠሮዬን አስተዳድር' : 'Manage My Booking'}
          </a>
        </div>

        <div>
          ${isEligibleCancel ? `
            <button type="button" class="btn btn-outline btn-sm" id="open-cancel-modal-btn" style="color: var(--error-text); border-color: var(--error-border);">
              ${i18n.t('confirmation.cancelBookingBtn')}
            </button>
          ` : `
            <span style="font-size: 11px; color: var(--muted); cursor: help;" title="${b.cancellationEligibility?.policyMessage || (isAm ? 'ክፍያው ተመላሽ አይሆንም' : 'Non-refundable')}">
              ℹ️ ${isAm ? 'የስረዛ የእፎይታ ጊዜ አብቅቷል' : 'Cancellation grace period ended'}
            </span>
          `}
        </div>
      </div>
    </div>
  `;

  // Attach cancel modal trigger if eligible
  const cancelBtn = document.getElementById('open-cancel-modal-btn');
  const confirmCancelBtn = document.getElementById('confirm-cancel-action-btn');
  const cancelModal = document.getElementById('cancel-modal');
  const cancelReasonInput = document.getElementById('cancel-reason-input');

  const closeCancelModal = () => {
    if (cancelModal) cancelModal.classList.remove('open');
  };
  const closeX = document.getElementById('cancel-modal-close-x');
  const keepBtn = document.getElementById('cancel-modal-keep-btn');
  if (closeX) closeX.addEventListener('click', closeCancelModal);
  if (keepBtn) keepBtn.addEventListener('click', closeCancelModal);

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      if (cancelModal) cancelModal.classList.add('open');
    });
  }

  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', async () => {
      confirmCancelBtn.classList.add('btn-loading');
      confirmCancelBtn.disabled = true;

      try {
        const res = await fetch('/api/bookings/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reference: b.reference,
            phone: b.phone,
            reason: cancelReasonInput ? cancelReasonInput.value.trim() : ''
          })
        });

        const data = await res.json();
        if (!res.ok) {
          const transErr = data.code ? i18n.t(`errors.${data.code}`, data.error) : data.error;
          throw new Error(transErr || (isAm ? 'ስረዛው አልተሳካም።' : 'Cancellation request failed.'));
        }

        if (cancelModal) cancelModal.classList.remove('open');
        alert(isAm ? 'ቀጠሮዎ ተሰርዟል። የከፈሉት ቅድመ ክፍያ ተመላሽ ይደረጋል።' : 'Your appointment has been cancelled. Your prepayment deposit will be returned.');
        loadConfirmationData();
      } catch (err) {
        alert(err.message);
      } finally {
        confirmCancelBtn.classList.remove('btn-loading');
        confirmCancelBtn.disabled = false;
      }
    });
  }
}
