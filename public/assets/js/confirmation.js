/**
 * Grace Touch Massage - Booking Confirmation Page Engine
 * Loads booking summary, live status badge, calendar download, and cancellation trigger
 */

document.addEventListener('DOMContentLoaded', () => {
  loadConfirmationData();
});

async function loadConfirmationData() {
  const params = new URLSearchParams(window.location.search);
  const ref = params.get('ref');

  const container = document.getElementById('confirmation-content');
  if (!container) return;

  if (!ref) {
    container.innerHTML = `
      <div class="alert alert-error" style="max-width: 600px; margin: 40px auto; text-align: center;">
        <h3>No Booking Reference Provided</h3>
        <p>Please enter your booking reference or use our lookup tool to find your appointment.</p>
        <a href="/lookup" class="btn btn-primary" style="margin-top: 16px;">Find My Booking</a>
      </div>
    `;
    return;
  }

  try {
    const res = await fetch(`/api/bookings/${encodeURIComponent(ref)}`);
    if (!res.ok) {
      throw new Error('Booking not found. Please verify the reference number.');
    }

    const { booking } = await res.json();
    renderConfirmationDetails(booking);
  } catch (err) {
    container.innerHTML = `
      <div class="alert alert-error" style="max-width: 600px; margin: 40px auto; text-align: center;">
        <h3>Unable to Retrieve Booking</h3>
        <p>${err.message}</p>
        <a href="/lookup" class="btn btn-secondary" style="margin-top: 16px;">Go to Booking Lookup</a>
      </div>
    `;
  }
}

function renderConfirmationDetails(b) {
  const container = document.getElementById('confirmation-content');
  if (!container) return;

  // Status Badge Class & Text
  const statusConfig = {
    PENDING_PAYMENT_VERIFICATION: { label: 'Pending Payment Verification', class: 'badge-pending', desc: 'Our team is verifying your prepayment transfer with the bank. This typically takes 15–60 minutes.' },
    CONFIRMED: { label: 'Confirmed & Scheduled', class: 'badge-confirmed', desc: 'Your prepayment is verified and your therapist is scheduled for your appointment.' },
    COMPLETED: { label: 'Completed', class: 'badge-completed', desc: 'This session has been delivered. Thank you for choosing Grace Touch!' },
    PAYMENT_REJECTED: { label: 'Payment Rejected', class: 'badge-rejected', desc: 'Your transaction reference could not be verified. Please contact support.' },
    CANCELLED_REFUND_DUE: { label: 'Cancelled – Refund Due', class: 'badge-refund-due', desc: 'Your booking was cancelled within the 8-working-hour grace period. Your prepayment deposit will be refunded.' },
    CANCELLED_REFUNDED: { label: 'Cancelled & Refunded', class: 'badge-refunded', desc: 'Your prepayment deposit has been refunded.' },
    NO_SHOW: { label: 'No Show', class: 'badge-noshow', desc: 'The client was unavailable upon therapist arrival.' }
  };

  const currentStatus = statusConfig[b.status] || { label: b.status, class: 'badge-pending', desc: '' };

  // Format Date & Time in EAT
  let dateFormatted = b.serviceDate;
  try {
    const d = new Date(`${b.serviceDate}T${b.serviceTime}:00`);
    dateFormatted = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  } catch {}

  const isEligibleCancel = b.cancellationEligibility?.eligibleForRefund && ['PENDING_PAYMENT_VERIFICATION', 'CONFIRMED'].includes(b.status);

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
          Thank You for Reserving with Grace Touch!
        </h2>
        <p style="color: var(--muted); font-size: var(--text-base); margin-bottom: var(--space-4);">
          Your in-home massage request has been successfully registered.
        </p>

        <!-- Reference & Status Badges -->
        <div style="display: flex; align-items: center; justify-content: center; gap: var(--space-3); flex-wrap: wrap;">
          <div style="background: var(--pink-50); border: 1px dashed var(--pink-300); padding: 8px 18px; border-radius: var(--radius-full); font-weight: 700; font-family: monospace; font-size: var(--text-lg); color: var(--pink-800);">
            Ref: ${b.reference}
          </div>
          <span class="badge ${currentStatus.class}" style="font-size: var(--text-sm); padding: 8px 16px;">
            ● ${currentStatus.label}
          </span>
        </div>
      </div>

      <!-- Status Explanation Notice -->
      <div class="alert alert-info" style="margin-bottom: var(--space-6);">
        <span>ℹ️</span>
        <div>
          <strong>Status Notice:</strong>
          <p style="margin: 0; font-size: var(--text-xs); color: var(--text);">${currentStatus.desc}</p>
        </div>
      </div>

      <!-- Appointment Details Grid -->
      <div class="grid grid-2" style="margin-bottom: var(--space-6);">
        <!-- Column 1: Service & Schedule -->
        <div style="background-color: #FFFDFE; border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-5);">
          <h4 style="color: var(--pink-700); font-size: var(--text-base); margin-bottom: var(--space-3); border-bottom: 1px solid var(--pink-100); padding-bottom: 6px;">
            🌿 Service &amp; Schedule
          </h4>
          <div class="review-data-grid" style="grid-template-columns: 1fr; gap: var(--space-3);">
            <div>
              <span class="review-label">Package</span>
              <div class="review-val">${b.packageTitle} (${b.durationMinutes} Minutes)</div>
            </div>
            <div>
              <span class="review-label">Date &amp; Time (EAT)</span>
              <div class="review-val">${dateFormatted} at ${b.serviceTime} EAT</div>
            </div>
            <div>
              <span class="review-label">Persons Receiving Massage</span>
              <div class="review-val">
                ${b.clients.map((c) => `${c.full_name} (${c.age} yrs)`).join(', ')}
              </div>
            </div>
          </div>
        </div>

        <!-- Column 2: Location & Destination -->
        <div style="background-color: #FFFDFE; border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-5);">
          <h4 style="color: var(--pink-700); font-size: var(--text-base); margin-bottom: var(--space-3); border-bottom: 1px solid var(--pink-100); padding-bottom: 6px;">
            📍 In-Home Destination
          </h4>
          <div class="review-data-grid" style="grid-template-columns: 1fr; gap: var(--space-3);">
            <div>
              <span class="review-label">Address</span>
              <div class="review-val">${b.addressFormatted}</div>
            </div>
            <div>
              <span class="review-label">Sub-City &amp; Landmark</span>
              <div class="review-val">${b.subcity} &bull; ${b.landmark || 'None provided'}</div>
            </div>
            <div>
              <span class="review-label">Client Contact Phone</span>
              <div class="review-val">${b.phone}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Financial Recap -->
      <div style="background-color: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-md); padding: var(--space-5); margin-bottom: var(--space-6);">
        <h4 style="color: var(--pink-800); font-size: var(--text-base); margin-bottom: var(--space-3);">
          💳 Payment Summary
        </h4>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: var(--text-sm);">
          <span>Total Service Amount:</span>
          <strong>${Number(b.totalPrice).toLocaleString()} ETB</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: var(--text-sm); color: var(--pink-700); font-weight: 700;">
          <span>30% Prepayment Deposit Submitted:</span>
          <span>${Number(b.prepaymentAmount).toLocaleString()} ETB</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: var(--text-sm); color: var(--muted);">
          <span>Remaining Balance (Due after massage):</span>
          <span>${Number(b.remainingBalance).toLocaleString()} ETB</span>
        </div>
        <div style="font-size: var(--text-xs); color: var(--muted); border-top: 1px dashed var(--pink-300); padding-top: 6px;">
          Method: <strong>${b.paymentMethod.toUpperCase()}</strong> &bull; Ref: <strong>${b.paymentReference}</strong> ${b.hasReceipt ? '&bull; Receipt: Attached' : ''}
        </div>
      </div>

      <!-- Quick Action Buttons -->
      <div style="display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; padding-top: var(--space-4); border-top: 1px solid var(--border-light);">
        <div style="display: flex; gap: var(--space-3); flex-wrap: wrap;">
          <a href="/api/bookings/${encodeURIComponent(b.reference)}/calendar" class="btn btn-secondary btn-sm" download>
            📅 Add to Calendar (.ics)
          </a>
          <a href="/lookup?ref=${encodeURIComponent(b.reference)}&phone=${encodeURIComponent(b.phone)}" class="btn btn-outline btn-sm">
            🔍 Manage My Booking
          </a>
        </div>

        <div>
          ${isEligibleCancel ? `
            <button type="button" class="btn btn-outline btn-sm" id="open-cancel-modal-btn" style="color: var(--error-text); border-color: var(--error-border);">
              Cancel Booking
            </button>
          ` : `
            <span style="font-size: 11px; color: var(--muted); cursor: help;" title="${b.cancellationEligibility?.policyMessage || 'Non-refundable'}">
              ℹ️ Cancellation grace period ended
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
        if (!res.ok) throw new Error(data.error || 'Cancellation request failed.');

        if (cancelModal) cancelModal.classList.remove('open');
        alert('Your appointment has been cancelled. Your prepayment deposit will be returned.');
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
