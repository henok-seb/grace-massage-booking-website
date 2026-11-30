/**
 * Grace Touch Massage - Admin Dashboard Logic
 * Table Filtering, Search, Pagination, Status Actions, Audit Trail, and CSV Export
 */

let currentFilters = {
  search: '',
  status: '',
  packageType: '',
  startDate: '',
  endDate: '',
  page: 1,
  limit: 15
};

let activeBookingDetail = null;

document.addEventListener('DOMContentLoaded', () => {
  verifyAdminSession();
  initDashboard();
});

async function verifyAdminSession() {
  try {
    const res = await fetch('/api/admin/me');
    if (!res.ok) {
      window.location.href = '/admin/login';
      return;
    }
    const data = await res.json();
    const userLabel = document.getElementById('admin-username-label');
    if (userLabel && data.admin) {
      userLabel.textContent = `${data.admin.username} (${data.admin.role})`;
    }
  } catch {
    window.location.href = '/admin/login';
  }
}

function initDashboard() {
  loadStats();
  loadBookings();
  setupFilterEvents();
  setupLogout();
  setupDispatchModal();
  setupAnalyticsModal();
}

/**
 * Fetch and Render KPI Stats
 */
async function loadStats() {
  try {
    const res = await fetch('/api/admin/stats');
    if (!res.ok) return;
    const { stats } = await res.json();

    setText('kpi-today-val', stats.todayBookings);
    setText('kpi-pending-val', stats.pendingVerification);
    setText('kpi-refund-val', stats.refundsDue);
    setText('kpi-revenue-val', `${Number(stats.confirmedRevenue).toLocaleString()} ETB`);
  } catch (err) {
    console.error('Failed to load stats:', err);
  }
}

/**
 * Fetch and Render Paginated Bookings Table
 */
async function loadBookings() {
  const tableBody = document.getElementById('bookings-table-body');
  if (!tableBody) return;

  tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 32px; color: var(--muted);">Loading bookings...</td></tr>`;

  try {
    const params = new URLSearchParams({
      search: currentFilters.search,
      status: currentFilters.status,
      packageType: currentFilters.packageType,
      startDate: currentFilters.startDate,
      endDate: currentFilters.endDate,
      page: currentFilters.page,
      limit: currentFilters.limit
    });

    const res = await fetch(`/api/admin/bookings?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to retrieve bookings.');

    const data = await res.json();
    renderBookingsTable(data.bookings);
    renderPagination(data.pagination);
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="7" style="text-align: center; padding: 32px; color: var(--error-text);">${err.message}</td></tr>`;
  }
}

function renderBookingsTable(bookings) {
  const tableBody = document.getElementById('bookings-table-body');
  if (!tableBody) return;

  if (bookings.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 48px; color: var(--muted);">
          <span style="font-size: 2rem; display: block; margin-bottom: 8px;">📭</span>
          No bookings found matching current filters.
        </td>
      </tr>
    `;
    return;
  }

  const statusBadge = (s) => {
    const map = {
      PENDING_PAYMENT_VERIFICATION: '<span class="badge badge-pending">Pending Verification</span>',
      CONFIRMED: '<span class="badge badge-confirmed">Confirmed</span>',
      COMPLETED: '<span class="badge badge-completed">Completed</span>',
      PAYMENT_REJECTED: '<span class="badge badge-rejected">Rejected</span>',
      CANCELLED_REFUND_DUE: '<span class="badge badge-refund-due">Refund Due</span>',
      CANCELLED_REFUNDED: '<span class="badge badge-refunded">Refunded</span>',
      NO_SHOW: '<span class="badge badge-noshow">No Show</span>'
    };
    return map[s] || `<span class="badge">${s}</span>`;
  };

  tableBody.innerHTML = bookings.map((b) => {
    const clientSummary = b.clients.map((c) => c.full_name).join(', ') || 'N/A';
    return `
      <tr>
        <td data-label="Reference">
          <span class="admin-table-ref">${b.reference}</span>
          <div style="font-size: 11px; color: var(--muted);">${b.created_at.split(' ')[0]}</div>
        </td>
        <td data-label="Status">${statusBadge(b.status)}</td>
        <td data-label="Package">
          <strong>${b.package_title}</strong>
          <div style="font-size: 11px; color: var(--muted);">${b.duration_minutes} Mins</div>
        </td>
        <td data-label="Client">
          <strong>${clientSummary}</strong>
          <div style="font-size: 12px; color: var(--pink-700); font-family: monospace;">${b.phone}</div>
        </td>
        <td data-label="Schedule">
          <strong>${b.service_date}</strong>
          <div style="font-size: 12px; color: var(--muted);">${b.service_time} EAT &bull; ${b.subcity}</div>
        </td>
        <td data-label="Payment">
          <div><strong>${Number(b.total_price).toLocaleString()} ETB</strong></div>
          <div style="font-size: 11px; color: var(--pink-700);">Prepaid: ${Number(b.prepayment_amount).toLocaleString()} ETB</div>
        </td>
        <td data-label="Action" style="text-align: right;">
          <button type="button" class="btn btn-sm btn-outline view-booking-btn" data-id="${b.id}" style="padding: 4px 10px; font-size: 12px; min-height: 36px;">
            Manage &rarr;
          </button>
        </td>
      </tr>
    `;
  }).join('');

  // Attach Detail Handlers
  document.querySelectorAll('.view-booking-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      openBookingDetail(id);
    });
  });
}

function renderPagination(p) {
  const container = document.getElementById('table-pagination');
  if (!container) return;

  container.innerHTML = `
    <div>Showing page <strong>${p.page}</strong> of <strong>${p.totalPages || 1}</strong> (${p.total} total bookings)</div>
    <div style="display: flex; gap: 8px;">
      <button class="btn btn-sm btn-outline" id="prev-page-btn" ${p.page <= 1 ? 'disabled' : ''}>&larr; Prev</button>
      <button class="btn btn-sm btn-outline" id="next-page-btn" ${p.page >= p.totalPages ? 'disabled' : ''}>Next &rarr;</button>
    </div>
  `;

  document.getElementById('prev-page-btn')?.addEventListener('click', () => {
    if (currentFilters.page > 1) {
      currentFilters.page--;
      loadBookings();
    }
  });

  document.getElementById('next-page-btn')?.addEventListener('click', () => {
    if (currentFilters.page < p.totalPages) {
      currentFilters.page++;
      loadBookings();
    }
  });
}

/**
 * Filter and Search Events
 */
function setupFilterEvents() {
  const searchInput = document.getElementById('admin-search-input');
  const statusFilter = document.getElementById('admin-status-filter');
  const packageFilter = document.getElementById('admin-package-filter');
  const refreshBtn = document.getElementById('admin-refresh-btn');
  const exportBtn = document.getElementById('admin-export-csv-btn');

  let debounceTimer = null;
  searchInput?.addEventListener('input', (e) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentFilters.search = e.target.value.trim();
      currentFilters.page = 1;
      loadBookings();
    }, 300);
  });

  statusFilter?.addEventListener('change', (e) => {
    currentFilters.status = e.target.value;
    currentFilters.page = 1;
    loadBookings();
  });

  packageFilter?.addEventListener('change', (e) => {
    currentFilters.packageType = e.target.value;
    currentFilters.page = 1;
    loadBookings();
  });

  refreshBtn?.addEventListener('click', () => {
    loadStats();
    loadBookings();
  });

  exportBtn?.addEventListener('click', () => {
    window.location.href = '/api/admin/export/csv';
  });

  // KPI Card Quick Filters
  document.getElementById('kpi-pending-card')?.addEventListener('click', () => {
    if (statusFilter) statusFilter.value = 'PENDING_PAYMENT_VERIFICATION';
    currentFilters.status = 'PENDING_PAYMENT_VERIFICATION';
    currentFilters.page = 1;
    loadBookings();
  });

  document.getElementById('kpi-refund-card')?.addEventListener('click', () => {
    if (statusFilter) statusFilter.value = 'CANCELLED_REFUND_DUE';
    currentFilters.status = 'CANCELLED_REFUND_DUE';
    currentFilters.page = 1;
    loadBookings();
  });
}

/**
 * Booking Detail Drawer / Modal
 */
async function openBookingDetail(id) {
  const modal = document.getElementById('booking-detail-modal');
  const body = document.getElementById('booking-detail-content');
  if (!modal || !body) return;

  body.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--muted);">Loading complete booking profile...</div>`;
  modal.classList.add('open');

  try {
    const res = await fetch(`/api/admin/bookings/${id}`);
    if (!res.ok) throw new Error('Could not load booking details.');

    const { booking } = await res.json();
    activeBookingDetail = booking;
    renderDetailModal(booking);
  } catch (err) {
    body.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
  }
}

function renderDetailModal(b) {
  const body = document.getElementById('booking-detail-content');
  if (!body) return;

  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${b.latitude},${b.longitude}`;

  body.innerHTML = `
    <!-- Top Reference & Status -->
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-4); border-bottom: 1px solid var(--border-light); padding-bottom: var(--space-3); flex-wrap: wrap; gap: 8px;">
      <div>
        <h3 style="margin: 0; color: var(--pink-800); font-family: monospace;">Ref: ${b.reference}</h3>
        <span style="font-size: 11px; color: var(--muted);">Created: ${b.created_at}</span>
      </div>
      <div>
        <span class="badge" style="font-size: 13px;">Status: <strong>${b.status}</strong></span>
      </div>
    </div>

    <!-- Client & In-Home Location Grid -->
    <div class="grid grid-2" style="margin-bottom: var(--space-5);">
      <div>
        <div class="detail-section-title">Client Details</div>
        <p style="margin: 0 0 4px; font-size: var(--text-sm);">
          <strong>Clients:</strong> ${b.clients.map((c) => `${c.full_name} (${c.age} yrs)`).join(', ')}
        </p>
        <p style="margin: 0 0 4px; font-size: var(--text-sm);">
          <strong>Phone:</strong> <a href="tel:${b.phone}">${b.phone}</a>
        </p>
        <p style="margin: 0 0 4px; font-size: var(--text-sm);">
          <strong>Email:</strong> ${b.email || 'None'}
        </p>
        <p style="margin: 0; font-size: var(--text-xs); color: var(--muted);">
          <strong>Preferences:</strong> ${b.special_notes || 'No special notes'}
        </p>
      </div>

      <div>
        <div class="detail-section-title">Destination &amp; Map</div>
        <p style="margin: 0 0 4px; font-size: var(--text-sm);">
          <strong>Address:</strong> ${b.address_formatted}
        </p>
        <p style="margin: 0 0 4px; font-size: var(--text-sm);">
          <strong>Sub-City:</strong> ${b.subcity} &bull; Landmark: ${b.landmark || 'None'}
        </p>
        <p style="margin: 0 0 6px; font-size: var(--text-xs); color: var(--muted);">
          Building: ${b.building_details || 'N/A'} &bull; Floor: ${b.floor_apartment || 'N/A'}
        </p>
        <a href="${mapsLink}" target="_blank" rel="noopener" class="btn btn-sm btn-secondary" style="font-size: 11px; padding: 4px 10px;">
          🗺️ Open in Google Maps (${b.latitude.toFixed(4)}, ${b.longitude.toFixed(4)})
        </a>
      </div>
    </div>

    <!-- Prepayment & Financial Details -->
    <div style="background-color: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-md); padding: var(--space-4); margin-bottom: var(--space-5);">
      <div class="detail-section-title" style="color: var(--pink-800); border-bottom-color: var(--pink-300);">Financial &amp; Prepayment Transfer</div>
      <div style="display: flex; justify-content: space-between; font-size: var(--text-sm); margin-bottom: 4px;">
        <span>Total Price: <strong>${Number(b.total_price).toLocaleString()} ETB</strong></span>
        <span>30% Deposit: <strong style="color: var(--pink-700);">${Number(b.prepayment_amount).toLocaleString()} ETB</strong></span>
        <span>Balance Due: <strong>${Number(b.remaining_balance).toLocaleString()} ETB</strong></span>
      </div>
      <div style="font-size: var(--text-xs); color: var(--muted); border-top: 1px dashed var(--pink-300); padding-top: 6px; margin-top: 4px; display: flex; justify-content: space-between; align-items: center;">
        <span>Method: <strong>${b.payment_method.toUpperCase()}</strong> &bull; Ref Number: <strong style="font-family: monospace;">${b.payment_reference}</strong></span>
        ${b.payment_receipt_path ? `
          <a href="/api/admin/bookings/${b.id}/receipt" target="_blank" class="btn btn-sm btn-outline" style="padding: 2px 8px; font-size: 11px;">
            📄 View Transfer Receipt
          </a>
        ` : '<span style="color: var(--muted); font-size: 11px;">(No receipt file uploaded)</span>'}
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="action-buttons-group">
      ${b.status === 'PENDING_PAYMENT_VERIFICATION' ? `
        <button class="btn btn-sm btn-primary action-btn" data-action="verify-payment" style="background-color: #2E7D32;">
          ✓ Verify Payment
        </button>
        <button class="btn btn-sm btn-outline action-btn" data-action="reject-payment" style="color: var(--error-text); border-color: var(--error-border);">
          ✗ Reject Payment
        </button>
      ` : ''}

      ${b.status === 'CONFIRMED' ? `
        <button class="btn btn-sm btn-primary action-btn" data-action="complete" style="background-color: #00796B;">
          ✓ Mark Completed
        </button>
        <button class="btn btn-sm btn-outline action-btn" data-action="no-show" style="color: #455A64; border-color: #B0BEC5;">
          Mark No-Show
        </button>
      ` : ''}

      ${b.status === 'CANCELLED_REFUND_DUE' ? `
        <button class="btn btn-sm btn-primary action-btn" data-action="refund" style="background-color: #4A148C;">
          💸 Mark Refund Processed
        </button>
      ` : ''}
    </div>

    <!-- Internal Admin Notes Notepad -->
    <div style="margin-top: var(--space-6); border-top: 1px solid var(--border-light); padding-top: var(--space-4);">
      <div class="detail-section-title">Internal Staff Notes</div>
      <div style="background: #F9F9F9; border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: 8px; font-size: var(--text-xs); font-family: monospace; max-height: 90px; overflow-y: auto; margin-bottom: 8px; white-space: pre-wrap;">
        ${b.internal_notes || 'No internal notes recorded yet.'}
      </div>
      <div style="display: flex; gap: 8px;">
        <input type="text" id="internal-note-input" class="form-input" placeholder="Type internal therapist/admin note..." style="font-size: var(--text-xs);">
        <button type="button" id="save-note-btn" class="btn btn-sm btn-secondary" style="white-space: nowrap;">Add Note</button>
      </div>
    </div>

    <!-- Audit Trail Timeline -->
    <div style="margin-top: var(--space-6); border-top: 1px solid var(--border-light); padding-top: var(--space-4);">
      <div class="detail-section-title">Audit Trail History</div>
      <div class="timeline">
        ${b.auditLogs.map((log) => `
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div style="flex: 1;">
              <div><strong>[${log.actor.toUpperCase()}]</strong> &bull; ${log.action} ${log.to_status ? `&rarr; <span class="badge" style="font-size: 10px; padding: 2px 6px;">${log.to_status}</span>` : ''}</div>
              <div class="timeline-desc">${log.notes || ''}</div>
            </div>
            <div class="timeline-time">${log.created_at}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Attach action triggers
  body.querySelectorAll('.action-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = btn.getAttribute('data-action');
      let bodyData = {};

      if (action === 'reject-payment') {
        const reason = prompt('Please enter the reason for payment rejection:');
        if (reason === null) return;
        bodyData.reason = reason;
      }

      if (action === 'refund') {
        const notes = prompt('Enter refund transfer transaction details (e.g. Telebirr reversal code):');
        if (notes === null) return;
        bodyData.notes = notes;
      }

      btn.classList.add('btn-loading');
      try {
        const res = await fetch(`/api/admin/bookings/${b.id}/${action}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyData)
        });
        const resData = await res.json();
        if (!res.ok) throw new Error(resData.error || 'Action failed.');

        loadStats();
        loadBookings();
        openBookingDetail(b.id);
      } catch (err) {
        alert(err.message);
      } finally {
        btn.classList.remove('btn-loading');
      }
    });
  });

  // Attach add note trigger
  document.getElementById('save-note-btn')?.addEventListener('click', async () => {
    const input = document.getElementById('internal-note-input');
    const noteText = input ? input.value.trim() : '';
    if (!noteText) return;

    try {
      const res = await fetch(`/api/admin/bookings/${b.id}/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: noteText })
      });
      if (!res.ok) throw new Error('Could not save note');
      openBookingDetail(b.id);
    } catch (err) {
      alert(err.message);
    }
  });
}

function setupLogout() {
  document.getElementById('admin-logout-btn')?.addEventListener('click', async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  });
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

/**
 * Therapist Daily Dispatch Itinerary Modal
 */
function setupDispatchModal() {
  const btn = document.getElementById('admin-dispatch-btn');
  const modal = document.getElementById('dispatch-modal');
  const picker = document.getElementById('dispatch-date-picker');
  const loadBtn = document.getElementById('dispatch-load-btn');
  const content = document.getElementById('dispatch-content');

  if (!btn || !modal) return;

  const todayStr = new Date().toISOString().split('T')[0];
  if (picker) picker.value = todayStr;

  const loadDispatch = async (date) => {
    content.innerHTML = '<div style="text-align: center; padding: var(--space-8);">Loading route sheet...</div>';
    try {
      const res = await fetch(`/api/admin/dispatch?date=${date}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load route sheet');

      if (!data.stops || data.stops.length === 0) {
        content.innerHTML = `
          <div style="text-align: center; padding: var(--space-8); color: var(--muted);">
            <div style="font-size: 32px; margin-bottom: 8px;">🛋️</div>
            <h4>No Confirmed Sessions Scheduled for ${date}</h4>
            <p style="font-size: var(--text-xs);">Sessions must be marked CONFIRMED or COMPLETED to appear on the dispatch route.</p>
          </div>
        `;
        return;
      }

      content.innerHTML = `
        <div style="margin-bottom: var(--space-4); display: flex; justify-content: space-between; align-items: center;">
          <h4 style="margin: 0; color: var(--text);">Itinerary: ${data.totalStops} In-Home Sessions Scheduled</h4>
          <span class="badge badge-confirmed">${date}</span>
        </div>
        <div style="display: flex; flex-direction: column; gap: var(--space-4);">
          ${data.stops.map((stop, index) => `
            <div style="background: var(--white); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-4); box-shadow: var(--shadow-sm);">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: var(--space-2);">
                <div style="display: flex; align-items: center; gap: var(--space-2);">
                  <span style="background: var(--pink-700); color: var(--white); width: 26px; height: 26px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 12px;">${index + 1}</span>
                  <span style="font-size: var(--text-base); font-weight: 700; color: var(--pink-700);">${stop.service_time} EAT</span>
                  <span class="badge ${stop.status === 'COMPLETED' ? 'badge-completed' : 'badge-confirmed'}">${stop.status}</span>
                </div>
                <span class="badge badge-warning" style="font-weight: 700;">Balance Due: ${stop.remaining_balance} ${stop.currency}</span>
              </div>

              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: var(--space-3); font-size: var(--text-xs); margin-bottom: var(--space-3);">
                <div>
                  <strong>Client:</strong> ${stop.clients?.map(c => `${c.full_name} (${c.age}y)`).join(', ') || 'N/A'}<br>
                  <strong>Phone:</strong> <a href="${stop.callLink}" style="color: var(--pink-700); font-weight: 600;">📞 ${stop.phone}</a><br>
                  <strong>Package:</strong> ${stop.package_title} (${stop.duration_minutes} min)
                </div>
                <div>
                  <strong>Address:</strong> ${stop.address_formatted}<br>
                  <strong>Sub-City:</strong> ${stop.subcity} · <strong>Landmark:</strong> ${stop.landmark || 'None'}<br>
                  ${stop.building_details ? `<strong>Building:</strong> ${stop.building_details}<br>` : ''}
                  ${stop.floor_apartment ? `<strong>Floor/Apt:</strong> ${stop.floor_apartment}` : ''}
                </div>
              </div>

              ${stop.special_notes ? `
                <div style="background: var(--pink-50); border-radius: 4px; padding: 6px 10px; font-size: 11px; color: var(--pink-900); margin-bottom: var(--space-3);">
                  <strong>Client Preference:</strong> ${stop.special_notes}
                </div>
              ` : ''}

              <div style="display: flex; gap: var(--space-2); justify-content: flex-end;">
                <a href="${stop.callLink}" class="btn btn-sm btn-outline" style="font-size: 11px;">
                  📞 Call Client
                </a>
                <a href="${stop.googleMapsUrl}" target="_blank" class="btn btn-sm btn-primary" style="font-size: 11px;">
                  📍 Open in Google Maps Navigation &rarr;
                </a>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } catch (err) {
      content.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
    }
  };

  btn.addEventListener('click', () => {
    modal.classList.add('open');
    loadDispatch(picker ? picker.value : todayStr);
  });

  loadBtn?.addEventListener('click', () => {
    loadDispatch(picker ? picker.value : todayStr);
  });
}

/**
 * Business Analytics & Revenue Breakdown Modal
 */
function setupAnalyticsModal() {
  const btn = document.getElementById('admin-analytics-btn');
  const modal = document.getElementById('analytics-modal');
  const content = document.getElementById('analytics-content');

  if (!btn || !modal) return;

  btn.addEventListener('click', async () => {
    modal.classList.add('open');
    content.innerHTML = '<div style="text-align: center; padding: var(--space-8);">Aggregating metrics...</div>';

    try {
      const res = await fetch('/api/admin/analytics');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch analytics');

      const a = data.analytics;

      content.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: var(--space-6);">
          <!-- 1. Package Revenue Breakdown -->
          <div style="background: var(--white); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-4);">
            <h4 style="margin: 0 0 var(--space-3) 0; color: var(--pink-700);">💆 Revenue by Experience Package</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-4);">
              ${a.packageStats.map(p => `
                <div style="background: var(--pink-50); border: 1px solid var(--pink-200); border-radius: var(--radius-sm); padding: var(--space-3);">
                  <div style="font-size: var(--text-xs); color: var(--muted); text-transform: uppercase; font-weight: 700;">${p.package_title}</div>
                  <div style="font-size: var(--text-xl); font-weight: 700; color: var(--text); margin: 4px 0;">${p.total_revenue.toLocaleString()} ETB</div>
                  <div style="font-size: var(--text-xs); color: var(--pink-700); font-weight: 600;">${p.booking_count} Completed/Confirmed Sessions</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- 2. Sub-city In-Home Demand -->
          <div style="background: var(--white); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-4);">
            <h4 style="margin: 0 0 var(--space-3) 0; color: var(--pink-700);">📍 Top Demand Zones (Sub-Cities)</h4>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              ${a.subcityStats.map(s => `
                <div>
                  <div style="display: flex; justify-content: space-between; font-size: var(--text-xs); font-weight: 600; margin-bottom: 2px;">
                    <span>${s.subcity}</span>
                    <span>${s.count} bookings</span>
                  </div>
                  <div style="background: #F0F0F0; border-radius: 4px; height: 8px; overflow: hidden;">
                    <div style="background: var(--pink-500); height: 100%; width: ${Math.min(100, (s.count / Math.max(1, a.subcityStats[0].count)) * 100)}%;"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- 3. Payment Method Share -->
          <div style="background: var(--white); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: var(--space-4);">
            <h4 style="margin: 0 0 var(--space-3) 0; color: var(--pink-700);">💳 Payment Gateway Utilization</h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--space-3);">
              ${a.paymentStats.map(pm => `
                <div style="border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: var(--space-3); text-align: center;">
                  <div style="font-weight: 700; text-transform: uppercase; font-size: var(--text-xs); color: var(--text);">${pm.payment_method}</div>
                  <div style="font-size: var(--text-lg); font-weight: 700; color: var(--pink-700); margin: 4px 0;">${pm.count} Txns</div>
                  <div style="font-size: 11px; color: var(--muted);">${pm.total_value.toLocaleString()} ETB processed</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    } catch (err) {
      content.innerHTML = `<div class="alert alert-error">${err.message}</div>`;
    }
  });
}
