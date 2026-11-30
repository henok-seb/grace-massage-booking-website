/**
 * Grace Touch Massage - Booking Lookup & Self-Service Cancellation Engine
 */

document.addEventListener('DOMContentLoaded', () => {
  initLookupPage();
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
        showLookupAlert('Please enter both your Booking Reference and Phone Number.', 'error');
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
      throw new Error(data.error || 'Booking not found. Please verify your reference and phone number.');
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
    PENDING_PAYMENT_VERIFICATION: { label: 'Pending Payment Verification', class: 'badge-pending' },
    CONFIRMED: { label: 'Confirmed & Scheduled', class: 'badge-confirmed' },
    COMPLETED: { label: 'Completed', class: 'badge-completed' },
    PAYMENT_REJECTED: { label: 'Payment Rejected', class: 'badge-rejected' },
    CANCELLED_REFUND_DUE: { label: 'Cancelled – Refund Due', class: 'badge-refund-due' },
    CANCELLED_REFUNDED: { label: 'Cancelled & Refunded', class: 'badge-refunded' },
    NO_SHOW: { label: 'No Show', class: 'badge-noshow' }
  };

  const currentStatus = statusConfig[b.status] || { label: b.status, class: 'badge-pending' };

  let dateFormatted = b.serviceDate;
  try {
    const d = new Date(`${b.serviceDate}T${b.serviceTime}:00`);
    dateFormatted = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  } catch {}

  const canCancel = b.cancellationEligibility?.eligibleForRefund && ['PENDING_PAYMENT_VERIFICATION', 'CONFIRMED'].includes(b.status);

  container.innerHTML = `
    <div class="card" style="box-shadow: var(--shadow-md); animation: fadeIn 0.3s ease;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-light); padding-bottom: var(--space-4); margin-bottom: var(--space-6); flex-wrap: wrap; gap: var(--space-3);">
        <div>
          <span style="font-size: var(--text-xs); color: var(--muted); text-transform: uppercase;">Booking Reference</span>
          <h3 style="margin: 0; color: var(--pink-800); font-family: monospace; font-size: var(--text-2xl);">${b.reference}</h3>
        </div>
        <div>
          <span class="badge ${currentStatus.class}" style="font-size: var(--text-sm); padding: 8px 16px;">
            ● ${currentStatus.label}
          </span>
        </div>
      </div>

      <!-- Grid Details -->
      <div class="grid grid-2" style="margin-bottom: var(--space-6);">
        <div style="background-color: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-md); padding: var(--space-4);">
          <h4 style="font-size: var(--text-base); color: var(--pink-700); margin-bottom: 8px;">🌿 Service Details</h4>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>Package:</strong> ${b.packageTitle} (${b.durationMinutes} mins)</p>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>Date &amp; Time:</strong> ${dateFormatted} at ${b.serviceTime} EAT</p>
          <p style="margin: 0; font-size: var(--text-sm);"><strong>Clients:</strong> ${b.clients.map((c) => `${c.full_name} (${c.age} yrs)`).join(', ')}</p>
        </div>

        <div style="background-color: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-md); padding: var(--space-4);">
          <h4 style="font-size: var(--text-base); color: var(--pink-700); margin-bottom: 8px;">📍 Destination Details</h4>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>Address:</strong> ${b.addressFormatted}</p>
          <p style="margin: 0 0 4px; font-size: var(--text-sm);"><strong>Sub-City:</strong> ${b.subcity}</p>
          <p style="margin: 0; font-size: var(--text-sm);"><strong>Landmark:</strong> ${b.landmark || 'None'}</p>
        </div>
      </div>

      <!-- Financial Status -->
      <div style="border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-4); margin-bottom: var(--space-6);">
        <div style="display: flex; justify-content: space-between; font-size: var(--text-sm); margin-bottom: 4px;">
          <span>Total Package Amount:</span>
          <strong>${Number(b.totalPrice).toLocaleString()} ETB</strong>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: var(--text-sm); color: var(--pink-700); font-weight: 700; margin-bottom: 4px;">
          <span>30% Prepayment Deposit:</span>
          <span>${Number(b.prepaymentAmount).toLocaleString()} ETB</span>
        </div>
        <div style="display: flex; justify-content: space-between; font-size: var(--text-sm); color: var(--muted); margin-bottom: 4px;">
          <span>Remaining Balance (Due after session):</span>
          <span>${Number(b.remainingBalance).toLocaleString()} ETB</span>
        </div>
        <div style="font-size: var(--text-xs); color: var(--muted); border-top: 1px dashed var(--border-light); padding-top: 6px; margin-top: 4px;">
          Payment Method: <strong>${b.paymentMethod.toUpperCase()}</strong> &bull; Ref: <strong>${b.paymentReference}</strong>
        </div>
      </div>

      <!-- Actions & Cancellation Policy Box -->
      <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-light); padding-top: var(--space-5); flex-wrap: wrap; gap: var(--space-3);">
        <a href="/api/bookings/${encodeURIComponent(b.reference)}/calendar" class="btn btn-secondary btn-sm" download>
          📅 Download Calendar (.ics)
        </a>

        <div>
          ${canCancel ? `
            <button type="button" class="btn btn-outline btn-sm" id="lookup-cancel-btn" style="color: var(--error-text); border-color: var(--error-border);">
              Cancel Appointment &amp; Request Refund
            </button>
          ` : `
            <span style="font-size: var(--text-xs); color: var(--muted);">
              ${b.cancellationEligibility?.policyMessage || 'Cancellation period ended.'}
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
          throw new Error(data.error || 'Failed to cancel appointment.');
        }

        if (modal) modal.classList.remove('open');
        showLookupAlert('Your cancellation has been processed. Your prepayment will be returned by our administration team.', 'success');
        
        // Reload details
        executeLookup(currentLoadedBooking.reference, currentLoadedBooking.phone);
      } catch (err) {
        alert(err.message);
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
