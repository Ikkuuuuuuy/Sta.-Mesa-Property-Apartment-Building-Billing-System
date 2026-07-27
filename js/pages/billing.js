// ============================================================
// billing.js — Monthly Billing Page
// ============================================================

import { DB } from '../db.js';
import { formatCurrency, getCurrentMonthYear, getMonthYearLabel, getPreviousMonthYear, getNextMonthYear, escapeHTML } from '../utils.js';
import { showModal, closeModal, showConfirm } from '../components/modal.js';
import { toast } from '../components/toast.js';

let currentMonth, currentYear;

export async function renderBilling(container) {
  const { month, year } = getCurrentMonthYear();
  currentMonth = month;
  currentYear = year;

  await renderBillingPage(container);
}

async function renderBillingPage(container) {
  const [rooms, tenants, settings, bills, payments] = await Promise.all([
    DB.getRooms(), DB.getActiveTenants(), DB.getSettings(),
    DB.getBillsByMonthYear(currentMonth, currentYear), DB.getPayments()
  ]);

  // Calculate bill stats
  const totalBilled = bills.reduce((s, b) => s + (b.totalAmount || 0), 0);
  const totalPaid = bills.reduce((s, b) => s + (b.paidAmount || 0), 0);
  const totalUnpaid = totalBilled - totalPaid;
  const paidCount = bills.filter(b => b.status === 'paid').length;
  const unpaidCount = bills.filter(b => b.status === 'unpaid' || b.status === 'partial').length;

  // Sort bills by room number 101 to 305 by default
  let sortedBills = [...bills].sort((a, b) => (parseInt(a.roomId) || 0) - (parseInt(b.roomId) || 0));
  let sortCol = 'room';
  let sortAsc = true;

  const renderTableBody = (items) => {
    return items.map(bill => {
      const balance = (bill.totalAmount || 0) - (bill.paidAmount || 0);
      return `
        <tr data-status="${bill.status}">
          <td class="td-room">${bill.roomId}</td>
          <td>${escapeHTML(bill.tenantName || '—')}</td>
          <td class="td-amount">${formatCurrency(bill.rent)}</td>
          <td class="td-amount">${formatCurrency(bill.waterBill)}</td>
          <td class="td-amount">${formatCurrency(bill.electricBill)}</td>
          <td class="td-amount">${formatCurrency(bill.wifiBill)}</td>
          <td class="td-amount" style="font-weight:700;">${formatCurrency(bill.totalAmount)}</td>
          <td class="td-amount" style="color:var(--accent-success);">${formatCurrency(bill.paidAmount || 0)}</td>
          <td class="td-amount" style="color:${balance > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'};">${formatCurrency(balance)}</td>
          <td><span class="badge ${bill.status === 'paid' ? 'badge-success' : bill.status === 'partial' ? 'badge-warning' : 'badge-danger'}">${bill.status}</span></td>
          <td class="td-actions">
            <button class="btn btn-ghost btn-sm btn-view-bill" data-bill-id="${bill.id}" title="View & Print Statements">👁️ View / Print</button>
            <button class="btn btn-ghost btn-sm btn-delete-bill" data-bill-id="${bill.id}" title="Delete">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  };

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Billing</h1>
      <p class="page-subtitle">Monthly bill generation and separated utility/rent statement management</p>
    </div>

    <div class="billing-month-nav">
      <button class="billing-nav-btn" id="btn-prev-month">◀</button>
      <div class="billing-month-label">${getMonthYearLabel(currentMonth, currentYear)}</div>
      <button class="billing-nav-btn" id="btn-next-month">▶</button>
      <div style="margin-left:auto;">
        <button class="btn btn-primary" id="btn-generate-bills">🧾 Generate Monthly Bills</button>
      </div>
    </div>

    <div class="billing-summary stagger-in">
      <div class="billing-summary-item">
        <div class="summary-label">Total Billed</div>
        <div class="summary-value" style="color:var(--text-primary);">${formatCurrency(totalBilled)}</div>
      </div>
      <div class="billing-summary-item">
        <div class="summary-label">Collected</div>
        <div class="summary-value" style="color:var(--accent-success);">${formatCurrency(totalPaid)}</div>
      </div>
      <div class="billing-summary-item">
        <div class="summary-label">Outstanding</div>
        <div class="summary-value" style="color:var(--accent-danger);">${formatCurrency(totalUnpaid)}</div>
      </div>
      <div class="billing-summary-item">
        <div class="summary-label">Bills</div>
        <div class="summary-value">${bills.length}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3 class="card-title">Bills for ${getMonthYearLabel(currentMonth, currentYear)}</h3>
        <div class="filter-pills">
          <button class="filter-pill active" data-filter="all">All (${bills.length})</button>
          <button class="filter-pill" data-filter="paid">Paid (${paidCount})</button>
          <button class="filter-pill" data-filter="unpaid">Unpaid (${unpaidCount})</button>
        </div>
      </div>

      ${bills.length > 0 ? `
        <div class="table-wrapper">
          <table class="data-table" id="bills-table">
            <thead>
              <tr>
                <th class="sortable-th" data-sort="room" style="cursor:pointer;" title="Click to sort by Room #">Room ⇕</th>
                <th>Tenant</th>
                <th class="sortable-th text-right" data-sort="rent" style="cursor:pointer;" title="Click to sort by Rent">Rent ⇕</th>
                <th class="sortable-th text-right" data-sort="water" style="cursor:pointer;" title="Click to sort by Water">Water ⇕</th>
                <th class="sortable-th text-right" data-sort="electric" style="cursor:pointer;" title="Click to sort by Electric">Electric ⇕</th>
                <th class="sortable-th text-right" data-sort="wifi" style="cursor:pointer;" title="Click to sort by WiFi">WiFi ⇕</th>
                <th class="sortable-th text-right" data-sort="total" style="cursor:pointer;" title="Click to sort by Total">Total ⇕</th>
                <th class="sortable-th text-right" data-sort="paid" style="cursor:pointer;" title="Click to sort by Paid">Paid ⇕</th>
                <th class="sortable-th text-right" data-sort="balance" style="cursor:pointer;" title="Click to sort by Balance">Balance ⇕</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="bills-tbody">
              ${renderTableBody(sortedBills)}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-icon">🧾</div>
          <div class="empty-title">No Bills Generated</div>
          <div class="empty-text">Click "Generate Monthly Bills" to create bills for all occupied rooms based on meter readings.</div>
        </div>
      `}
    </div>
  `;

  // Attach column sort handlers
  container.querySelectorAll('.sortable-th').forEach(th => {
    th.addEventListener('click', () => {
      const field = th.dataset.sort;
      if (sortCol === field) {
        sortAsc = !sortAsc;
      } else {
        sortCol = field;
        sortAsc = true;
      }

      sortedBills.sort((a, b) => {
        let valA = 0, valB = 0;
        if (field === 'room') {
          valA = parseInt(a.roomId) || 0;
          valB = parseInt(b.roomId) || 0;
        } else if (field === 'rent') { valA = a.rent || 0; valB = b.rent || 0; }
        else if (field === 'water') { valA = a.waterBill || 0; valB = b.waterBill || 0; }
        else if (field === 'electric') { valA = a.electricBill || 0; valB = b.electricBill || 0; }
        else if (field === 'wifi') { valA = a.wifiBill || 0; valB = b.wifiBill || 0; }
        else if (field === 'total') { valA = a.totalAmount || 0; valB = b.totalAmount || 0; }
        else if (field === 'paid') { valA = a.paidAmount || 0; valB = b.paidAmount || 0; }
        else if (field === 'balance') {
          valA = (a.totalAmount || 0) - (a.paidAmount || 0);
          valB = (b.totalAmount || 0) - (b.paidAmount || 0);
        }

        return sortAsc ? valA - valB : valB - valA;
      });

      const tbody = container.querySelector('#bills-tbody');
      if (tbody) tbody.innerHTML = renderTableBody(sortedBills);

      // Re-attach view & delete event listeners
      attachBillRowListeners(container);
    });
  });

  // Month navigation
  container.querySelector('#btn-prev-month').addEventListener('click', () => {
    const p = getPreviousMonthYear(currentMonth, currentYear);
    currentMonth = p.month;
    currentYear = p.year;
    renderBillingPage(container);
  });

  container.querySelector('#btn-next-month').addEventListener('click', () => {
    const n = getNextMonthYear(currentMonth, currentYear);
    currentMonth = n.month;
    currentYear = n.year;
    renderBillingPage(container);
  });

  // Generate bills
  container.querySelector('#btn-generate-bills').addEventListener('click', () => {
    generateBills(container);
  });

  // Filter pills
  container.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      container.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const filter = pill.dataset.filter;
      container.querySelectorAll('#bills-table tbody tr').forEach(row => {
        if (filter === 'all') {
          row.style.display = '';
        } else {
          const status = row.dataset.status;
          row.style.display = (filter === 'unpaid' && (status === 'unpaid' || status === 'partial')) ||
                              filter === status ? '' : 'none';
        }
      });
    });
  });

  attachBillRowListeners(container);
}

function attachBillRowListeners(container) {
  // View bill details
  container.querySelectorAll('.btn-view-bill').forEach(btn => {
    btn.onclick = async () => {
      const bill = await DB.getBill(Number(btn.dataset.billId));
      if (bill) showBillDetail(bill);
    };
  });

  // Delete bill
  container.querySelectorAll('.btn-delete-bill').forEach(btn => {
    btn.onclick = async () => {
      const billId = Number(btn.dataset.billId);
      showConfirm({
        title: 'Delete Bill',
        message: 'Are you sure you want to delete this bill? This action cannot be undone.',
        icon: '🗑️',
        confirmLabel: 'Delete',
        onConfirm: async () => {
          await DB.deleteBill(billId);
          toast.success('Bill deleted');
          renderBillingPage(container);
        }
      });
    };
  });
}

async function generateBills(container) {
  const [rooms, tenants, settings] = await Promise.all([
    DB.getRooms(), DB.getActiveTenants(), DB.getSettings()
  ]);

  const occupiedRooms = rooms.filter(r => r.status === 'occupied');
  if (occupiedRooms.length === 0) {
    toast.warning('No occupied rooms to bill');
    return;
  }

  // Get readings for current month
  const currentReadings = await DB.getMeterReadingsByMonthYear(currentMonth, currentYear);
  const readingMap = {};
  currentReadings.forEach(r => readingMap[r.roomId] = r);

  // Check if bills already exist
  const existingBills = await DB.getBillsByMonthYear(currentMonth, currentYear);
  const existingMap = {};
  existingBills.forEach(b => existingMap[b.roomId] = b);

  let generatedCount = 0;
  let updatedCount = 0;

  for (const room of occupiedRooms) {
    const tenant = tenants.find(t => t.roomId === room.id);
    if (!tenant) continue;

    // Get meter readings and month-specific rates
    const reading = readingMap[room.id];
    const waterRate = reading?.waterRate ?? settings.waterRate ?? 40;
    const electricRate = reading?.electricRate ?? settings.electricRate ?? 13;

    const waterUsage = reading ? Math.max(0, (reading.waterCurr || 0) - (reading.waterPrev || 0)) : 0;
    const electricUsage = reading ? Math.max(0, (reading.electricCurr || 0) - (reading.electricPrev || 0)) : 0;

    const waterBill = waterUsage * waterRate;
    const electricBill = electricUsage * electricRate;
    const wifiBill = settings.wifiRate || 650;
    const totalAmount = room.monthlyRent + waterBill + electricBill + wifiBill;

    const existing = existingMap[room.id];

    const bill = {
      ...(existing || {}),
      roomId: room.id,
      tenantId: tenant.id,
      tenantName: tenant.name,
      month: currentMonth,
      year: currentYear,
      rent: room.monthlyRent,
      waterBill,
      waterUsage,
      waterRate,
      waterPrev: reading?.waterPrev ?? 0,
      waterCurr: reading?.waterCurr ?? 0,
      electricBill,
      electricUsage,
      electricRate,
      electricPrev: reading?.electricPrev ?? 0,
      electricCurr: reading?.electricCurr ?? 0,
      wifiBill,
      totalAmount,
      paidAmount: existing ? (existing.paidAmount || 0) : 0,
      status: existing ? (existing.paidAmount >= totalAmount ? 'paid' : (existing.paidAmount > 0 ? 'partial' : 'unpaid')) : 'unpaid',
      dateCreated: `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
      dueDate: `${currentYear}-${String(currentMonth).padStart(2, '0')}-03`,
      dateGenerated: new Date().toISOString(),
    };

    await DB.saveBill(bill);
    if (existing) updatedCount++;
    else generatedCount++;
  }

  if (generatedCount > 0 || updatedCount > 0) {
    toast.success(`Bills processed for ${getMonthYearLabel(currentMonth, currentYear)} (${generatedCount} new, ${updatedCount} updated)`);
  }

  renderBillingPage(container);
}

function showBillDetail(bill) {
  const balance = (bill.totalAmount || 0) - (bill.paidAmount || 0);

  const rentPaid = bill.rentPaid || 0;
  const waterPaid = bill.waterPaid || 0;
  const electricPaid = bill.electricPaid || 0;
  const wifiPaid = bill.wifiPaid || 0;

  const rentBal = Math.max(0, (bill.rent || 0) - rentPaid);
  const waterBal = Math.max(0, (bill.waterBill || 0) - waterPaid);
  const electricBal = Math.max(0, (bill.electricBill || 0) - electricPaid);
  const wifiBal = Math.max(0, (bill.wifiBill || 0) - wifiPaid);

  showModal({
    title: `Bill & Itemized Payments — Room ${bill.roomId}`,
    size: 'lg',
    content: `
      <div style="display:flex;justify-content:space-between;margin-bottom:20px;">
        <div>
          <div style="font-size:12px;color:var(--text-tertiary);text-transform:uppercase;">Tenant</div>
          <div style="font-size:16px;font-weight:600;">${escapeHTML(bill.tenantName)}</div>
        </div>
        <div style="text-align:right;">
          <div style="font-size:12px;color:var(--text-tertiary);text-transform:uppercase;">Billing Period</div>
          <div style="font-size:16px;font-weight:600;">${getMonthYearLabel(bill.month, bill.year)}</div>
        </div>
      </div>

      <div class="section-header" style="margin-top:10px;">
        <span class="section-icon">📑</span>
        <h3>Separated Bills & Payment Status</h3>
        <div class="section-line"></div>
      </div>

      <div class="bill-line-items">
        <!-- RENT -->
        <div class="bill-line-item">
          <div>
            <div style="font-weight:600;display:flex;align-items:center;gap:8px;">
              🏠 Monthly Rent
              <span class="badge ${rentBal === 0 ? 'badge-success' : rentPaid > 0 ? 'badge-warning' : 'badge-danger'}">
                ${rentBal === 0 ? 'PAID' : rentPaid > 0 ? 'PARTIAL' : 'UNPAID'}
              </span>
            </div>
            <div style="font-size:11px;color:var(--text-tertiary);">Fixed monthly rent | Paid: ${formatCurrency(rentPaid)}</div>
          </div>
          <div style="text-align:right;">
            <div class="item-value">${formatCurrency(bill.rent)}</div>
            <div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px;">
              ${rentBal > 0 ? `<button class="btn btn-success btn-sm" onclick="window.payBillCategory(${bill.id}, 'rent')">💳 Pay Rent</button>` : ''}
              <button class="btn btn-ghost btn-sm" onclick="window.printSingleBill(${bill.id}, 'rent')">🖨️ Print</button>
            </div>
          </div>
        </div>

        <!-- WATER -->
        <div class="bill-line-item">
          <div>
            <div style="font-weight:600;display:flex;align-items:center;gap:8px;">
              💧 Water Bill
              <span class="badge ${waterBal === 0 ? 'badge-success' : waterPaid > 0 ? 'badge-warning' : 'badge-danger'}">
                ${waterBal === 0 ? 'PAID' : waterPaid > 0 ? 'PARTIAL' : 'UNPAID'}
              </span>
            </div>
            <div style="font-size:11px;color:var(--text-tertiary);">
              Usage: ${(bill.waterUsage || 0).toFixed(2)} cu.m. (${bill.waterPrev ?? 0} → ${bill.waterCurr ?? 0}) @ ${formatCurrency(bill.waterRate || 40)}/cu.m. | Paid: ${formatCurrency(waterPaid)}
            </div>
          </div>
          <div style="text-align:right;">
            <div class="item-value">${formatCurrency(bill.waterBill)}</div>
            <div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px;">
              ${waterBal > 0 ? `<button class="btn btn-success btn-sm" onclick="window.payBillCategory(${bill.id}, 'water')">💳 Pay Water</button>` : ''}
              <button class="btn btn-ghost btn-sm" onclick="window.printSingleBill(${bill.id}, 'water')">🖨️ Print</button>
            </div>
          </div>
        </div>

        <!-- ELECTRIC -->
        <div class="bill-line-item">
          <div>
            <div style="font-weight:600;display:flex;align-items:center;gap:8px;">
              ⚡ Electric Bill
              <span class="badge ${electricBal === 0 ? 'badge-success' : electricPaid > 0 ? 'badge-warning' : 'badge-danger'}">
                ${electricBal === 0 ? 'PAID' : electricPaid > 0 ? 'PARTIAL' : 'UNPAID'}
              </span>
            </div>
            <div style="font-size:11px;color:var(--text-tertiary);">
              Usage: ${(bill.electricUsage || 0).toFixed(2)} kWh (${bill.electricPrev ?? 0} → ${bill.electricCurr ?? 0}) @ ${formatCurrency(bill.electricRate || 13)}/kWh | Paid: ${formatCurrency(electricPaid)}
            </div>
          </div>
          <div style="text-align:right;">
            <div class="item-value">${formatCurrency(bill.electricBill)}</div>
            <div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px;">
              ${electricBal > 0 ? `<button class="btn btn-success btn-sm" onclick="window.payBillCategory(${bill.id}, 'electric')">💳 Pay Electric</button>` : ''}
              <button class="btn btn-ghost btn-sm" onclick="window.printSingleBill(${bill.id}, 'electric')">🖨️ Print</button>
            </div>
          </div>
        </div>

        <!-- WIFI -->
        <div class="bill-line-item">
          <div>
            <div style="font-weight:600;display:flex;align-items:center;gap:8px;">
              📶 WiFi Bill
              <span class="badge ${wifiBal === 0 ? 'badge-success' : wifiPaid > 0 ? 'badge-warning' : 'badge-danger'}">
                ${wifiBal === 0 ? 'PAID' : wifiPaid > 0 ? 'PARTIAL' : 'UNPAID'}
              </span>
            </div>
            <div style="font-size:11px;color:var(--text-tertiary);">Flat internet fee per room | Paid: ${formatCurrency(wifiPaid)}</div>
          </div>
          <div style="text-align:right;">
            <div class="item-value">${formatCurrency(bill.wifiBill)}</div>
            <div style="display:flex;gap:4px;justify-content:flex-end;margin-top:4px;">
              ${wifiBal > 0 ? `<button class="btn btn-success btn-sm" onclick="window.payBillCategory(${bill.id}, 'wifi')">💳 Pay WiFi</button>` : ''}
              <button class="btn btn-ghost btn-sm" onclick="window.printSingleBill(${bill.id}, 'wifi')">🖨️ Print</button>
            </div>
          </div>
        </div>
      </div>

      <div class="bill-total">
        <span class="total-label">Grand Total Statement</span>
        <span class="total-value">${formatCurrency(bill.totalAmount)}</span>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding:12px 16px;background:rgba(255,255,255,0.02);border-radius:var(--radius-sm);">
        <div>
          <span style="color:var(--text-secondary);">Paid: </span>
          <span style="font-weight:600;color:var(--accent-success);">${formatCurrency(bill.paidAmount || 0)}</span>
          <span style="color:var(--text-secondary);margin-left:12px;">Balance: </span>
          <span style="font-weight:600;color:${balance > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'};">${formatCurrency(balance)}</span>
        </div>
        <span class="badge ${bill.status === 'paid' ? 'badge-success' : bill.status === 'partial' ? 'badge-warning' : 'badge-danger'}">${bill.status}</span>
      </div>
    `,
    actions: [
      { label: '🖨️ Print Full Statement', class: 'btn-primary', onClick: () => printBill(bill, 'full') },
      { label: 'Close', class: 'btn-secondary', onClick: () => closeModal() },
    ]
  });
}

// Global window helper for paying individual categories
window.payBillCategory = async function(billId, category) {
  closeModal();
  location.hash = '#/payments';
  setTimeout(async () => {
    const bill = await DB.getBill(billId);
    if (bill) {
      const container = document.getElementById('main-content');
      const unpaidBills = (await DB.getBills()).filter(b => b.status === 'unpaid' || b.status === 'partial');
      // Import/trigger openPaymentFormForBill from payments page or window helper
      window.triggerPayBillModal(bill, category);
    }
  }, 100);
};

// Global window helper for printing individual category bills
window.printSingleBill = async function(billId, category) {
  const bill = await DB.getBill(billId);
  if (bill) printBill(bill, category);
};

function printBill(bill, category = 'full') {
  const periodStr = getMonthYearLabel(bill.month, bill.year);
  let title = `Bill Statement - Room ${bill.roomId}`;
  let contentHtml = '';

  if (category === 'water') {
    title = `Water Bill - Room ${bill.roomId} (${periodStr})`;
    contentHtml = `
      <h3>💧 Water Sub-Meter Statement</h3>
      <table>
        <tr><th>Reading Period</th><td>${periodStr}</td></tr>
        <tr><th>Previous Reading</th><td>${bill.waterPrev ?? 0} cu.m.</td></tr>
        <tr><th>Current Reading</th><td>${bill.waterCurr ?? 0} cu.m.</td></tr>
        <tr><th>Total Consumption</th><td><strong>${(bill.waterUsage || 0).toFixed(2)} cu.m.</strong></td></tr>
        <tr><th>Applicable Rate for Month</th><td>${formatCurrency(bill.waterRate || 40)} per cu.m.</td></tr>
        <tr class="total-row"><th>TOTAL WATER CHARGE</th><td class="text-right">${formatCurrency(bill.waterBill)}</td></tr>
      </table>
    `;
  } else if (category === 'electric') {
    title = `Electricity Bill - Room ${bill.roomId} (${periodStr})`;
    contentHtml = `
      <h3>⚡ Electricity Sub-Meter Statement</h3>
      <table>
        <tr><th>Reading Period</th><td>${periodStr}</td></tr>
        <tr><th>Previous Reading</th><td>${bill.electricPrev ?? 0} kWh</td></tr>
        <tr><th>Current Reading</th><td>${bill.electricCurr ?? 0} kWh</td></tr>
        <tr><th>Total Consumption</th><td><strong>${(bill.electricUsage || 0).toFixed(2)} kWh</strong></td></tr>
        <tr><th>Applicable Rate for Month</th><td>${formatCurrency(bill.electricRate || 13)} per kWh</td></tr>
        <tr class="total-row"><th>TOTAL ELECTRIC CHARGE</th><td class="text-right">${formatCurrency(bill.electricBill)}</td></tr>
      </table>
    `;
  } else if (category === 'rent') {
    title = `Rent Statement - Room ${bill.roomId} (${periodStr})`;
    contentHtml = `
      <h3>🏠 Room Rent Statement</h3>
      <table>
        <tr><th>Billing Period</th><td>${periodStr}</td></tr>
        <tr class="total-row"><th>MONTHLY RENT DUE</th><td class="text-right">${formatCurrency(bill.rent)}</td></tr>
      </table>
    `;
  } else if (category === 'wifi') {
    title = `WiFi Bill - Room ${bill.roomId} (${periodStr})`;
    contentHtml = `
      <h3>📶 Internet / WiFi Statement</h3>
      <table>
        <tr><th>Billing Period</th><td>${periodStr}</td></tr>
        <tr class="total-row"><th>MONTHLY WIFI CHARGE</th><td class="text-right">${formatCurrency(bill.wifiBill)}</td></tr>
      </table>
    `;
  } else {
    contentHtml = `
      <h3>Combined Billing Statement</h3>
      <table>
        <thead>
          <tr><th>Category</th><th>Details</th><th class="text-right">Amount</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>🏠 Monthly Rent</td>
            <td>Fixed room rental fee</td>
            <td class="text-right">${formatCurrency(bill.rent)}</td>
          </tr>
          <tr>
            <td>💧 Water Bill</td>
            <td>${(bill.waterUsage || 0).toFixed(2)} cu.m. @ ${formatCurrency(bill.waterRate || 40)}/cu.m.</td>
            <td class="text-right">${formatCurrency(bill.waterBill)}</td>
          </tr>
          <tr>
            <td>⚡ Electricity Bill</td>
            <td>${(bill.electricUsage || 0).toFixed(2)} kWh @ ${formatCurrency(bill.electricRate || 13)}/kWh</td>
            <td class="text-right">${formatCurrency(bill.electricBill)}</td>
          </tr>
          <tr>
            <td>📶 WiFi Connection</td>
            <td>Fixed monthly rate per room</td>
            <td class="text-right">${formatCurrency(bill.wifiBill)}</td>
          </tr>
          <tr class="total-row">
            <td colspan="2">GRAND TOTAL</td>
            <td class="text-right">${formatCurrency(bill.totalAmount)}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  const printWindow = window.open('', '_blank');
  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>${title}</title>
      <style>
        body { font-family: 'Inter', Arial, sans-serif; padding: 40px; color: #111; max-width: 650px; margin: 0 auto; }
        h2 { margin-bottom: 2px; color: #000; }
        .subtitle { color: #555; margin-bottom: 20px; font-size: 14px; }
        table { width: 100%; border-collapse: collapse; margin: 16px 0; }
        th, td { padding: 10px 12px; border: 1px solid #ddd; text-align: left; font-size: 14px; }
        th { background: #f8f9fa; font-weight: 600; }
        .total-row { font-weight: 700; font-size: 16px; background: #e6f4ea; }
        .text-right { text-align: right; }
        .footer { margin-top: 36px; font-size: 12px; color: #777; border-top: 1px solid #eee; padding-top: 12px; }
        .header-box { border-bottom: 2px solid #333; padding-bottom: 12px; margin-bottom: 16px; }
      </style>
    </head>
    <body>
      <div class="header-box">
        <h2>Property Billing Statement</h2>
        <p class="subtitle">Room ${bill.roomId} — ${periodStr}</p>
        <p><strong>Tenant:</strong> ${escapeHTML(bill.tenantName)}</p>
      </div>

      ${contentHtml}

      <div style="margin-top:20px;padding:12px;background:#f9f9f9;border-radius:4px;">
        <p style="margin:4px 0;"><strong>Status:</strong> ${bill.status.toUpperCase()}</p>
        <p style="margin:4px 0;"><strong>Paid Amount:</strong> ${formatCurrency(bill.paidAmount || 0)}</p>
        <p style="margin:4px 0;"><strong>Remaining Balance:</strong> ${formatCurrency((bill.totalAmount || 0) - (bill.paidAmount || 0))}</p>
      </div>

      <div class="footer">
        Generated on ${new Date().toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
      </div>
    </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.print();
}
