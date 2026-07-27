// ============================================================
// payments.js — Payment Recording & Tracking Page
// ============================================================

import { DB } from '../db.js';
import { formatCurrency, formatDate, getCurrentMonthYear, getMonthYearLabel, escapeHTML } from '../utils.js';
import { showModal, closeModal, showConfirm } from '../components/modal.js';
import { toast } from '../components/toast.js';

export async function renderPayments(container) {
  const [bills, payments, rooms, tenants, proofs] = await Promise.all([
    DB.getBills(), DB.getPayments(), DB.getRooms(), DB.getActiveTenants(), DB.getPaymentProofs()
  ]);

  const { month, year } = getCurrentMonthYear();

  // Stats
  const totalPayments = payments.reduce((s, p) => s + (p.amount || 0), 0);
  const monthPayments = payments.filter(p => {
    const d = new Date(p.date);
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  });
  const monthTotal = monthPayments.reduce((s, p) => s + (p.amount || 0), 0);

  // Pending tenant uploaded payment proofs
  const pendingProofs = proofs.filter(p => p.status === 'pending');

  // Unpaid bills
  const unpaidBills = bills.filter(b => b.status === 'unpaid' || b.status === 'partial');

  // Sort payments newest first
  const sortedPayments = [...payments].sort((a, b) => new Date(b.date) - new Date(a.date));

  container.innerHTML = `
    <div class="page-header flex justify-between items-center">
      <div>
        <h1 class="page-title">Payments & Confirmations</h1>
        <p class="page-subtitle">Record payments and confirm tenant uploaded payment receipts</p>
      </div>
      <button class="btn btn-primary" id="btn-new-payment">💰 Record Payment</button>
    </div>

    <div class="payment-summary-row stagger-in">
      <div class="payment-stat">
        <div class="stat-label">This Month</div>
        <div class="stat-value" style="color:var(--accent-success);">${formatCurrency(monthTotal)}</div>
      </div>
      <div class="payment-stat">
        <div class="stat-label">Pending Confirmations</div>
        <div class="stat-value" style="color:var(--accent-warning);">${pendingProofs.length}</div>
      </div>
      <div class="payment-stat">
        <div class="stat-label">Payments This Month</div>
        <div class="stat-value">${monthPayments.length}</div>
      </div>
      <div class="payment-stat">
        <div class="stat-label">Unpaid Bills</div>
        <div class="stat-value" style="color:var(--accent-danger);">${unpaidBills.length}</div>
      </div>
    </div>

    ${pendingProofs.length > 0 ? `
      <div class="card mt-24" style="border: 1px solid rgba(251, 191, 36, 0.3);">
        <div class="card-header">
          <h3 class="card-title">📥 Pending Tenant Payment Receipts (${pendingProofs.length})</h3>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Submitted</th>
                <th>Room</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Ref #</th>
                <th>Receipt</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${pendingProofs.map(p => `
                <tr>
                  <td>${formatDate(p.dateSubmitted, 'short')}</td>
                  <td class="td-room">Room ${p.roomId}</td>
                  <td><span class="badge ${getCategoryBadgeClass(p.category)}">${getCategoryLabel(p.category)}</span></td>
                  <td class="td-amount" style="color:var(--accent-success);">${formatCurrency(p.amount)}</td>
                  <td>${escapeHTML(p.method)}</td>
                  <td><strong>${escapeHTML(p.refNumber)}</strong></td>
                  <td>
                    ${p.receiptPhoto ? `<button class="btn btn-ghost btn-sm btn-view-receipt" data-img="${p.receiptPhoto}">🖼️ View Photo</button>` : '—'}
                  </td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-success btn-sm btn-approve-proof" data-proof-id="${p.id}">✓ Confirm Payment</button>
                      <button class="btn btn-danger btn-sm btn-reject-proof" data-proof-id="${p.id}">✕ Reject</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    ${unpaidBills.length > 0 ? `
      <div class="card mt-24">
        <div class="card-header">
          <h3 class="card-title">⚠️ Outstanding Bills & Itemized Balances</h3>
        </div>
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Tenant</th>
                <th>Period</th>
                <th>Rent Bal</th>
                <th>Water Bal</th>
                <th>Electric Bal</th>
                <th>WiFi Bal</th>
                <th>Total Bal</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${unpaidBills.map(bill => {
                const rentBal = Math.max(0, (bill.rent || 0) - (bill.rentPaid || 0));
                const waterBal = Math.max(0, (bill.waterBill || 0) - (bill.waterPaid || 0));
                const electricBal = Math.max(0, (bill.electricBill || 0) - (bill.electricPaid || 0));
                const wifiBal = Math.max(0, (bill.wifiBill || 0) - (bill.wifiPaid || 0));
                const totalBal = (bill.totalAmount || 0) - (bill.paidAmount || 0);

                return `
                  <tr>
                    <td class="td-room">${bill.roomId}</td>
                    <td>${escapeHTML(bill.tenantName || '—')}</td>
                    <td>${getMonthYearLabel(bill.month, bill.year)}</td>
                    <td class="td-amount" style="color:${rentBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'};">${formatCurrency(rentBal)}</td>
                    <td class="td-amount" style="color:${waterBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'};">${formatCurrency(waterBal)}</td>
                    <td class="td-amount" style="color:${electricBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'};">${formatCurrency(electricBal)}</td>
                    <td class="td-amount" style="color:${wifiBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'};">${formatCurrency(wifiBal)}</td>
                    <td class="td-amount" style="font-weight:700;color:var(--accent-danger);">${formatCurrency(totalBal)}</td>
                    <td>
                      <button class="btn btn-success btn-sm btn-pay-bill" data-bill-id="${bill.id}">Pay Item</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : ''}

    <div class="card mt-24">
      <div class="card-header">
        <h3 class="card-title">Payment History</h3>
      </div>
      ${sortedPayments.length > 0 ? `
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Room</th>
                <th>Tenant</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${sortedPayments.map(p => `
                <tr>
                  <td>${formatDate(p.date, 'short')}</td>
                  <td class="td-room">${p.roomId || '—'}</td>
                  <td>${escapeHTML(p.tenantName || '—')}</td>
                  <td><span class="badge ${getCategoryBadgeClass(p.category)}">${getCategoryLabel(p.category)}</span></td>
                  <td class="td-amount" style="color:var(--accent-success);">${formatCurrency(p.amount)}</td>
                  <td><span class="badge badge-default">${p.method || 'Cash'}</span></td>
                  <td style="font-size:12px;color:var(--text-tertiary);">${escapeHTML(p.reference || '—')}</td>
                  <td style="font-size:12px;color:var(--text-tertiary);">${escapeHTML(p.notes || '—')}</td>
                  <td>
                    <button class="btn btn-ghost btn-sm btn-delete-payment" data-payment-id="${p.id}" title="Delete">🗑️</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state">
          <div class="empty-icon">💰</div>
          <div class="empty-title">No Payments Recorded</div>
          <div class="empty-text">Record a payment to start tracking your collections.</div>
        </div>
      `}
    </div>
  `;

  // Approve pending proof buttons
  container.querySelectorAll('.btn-approve-proof').forEach(btn => {
    btn.addEventListener('click', async () => {
      const proofId = Number(btn.dataset.proofId);
      const proof = await DB.getPaymentProof(proofId);
      if (!proof) return;

      // Find matching bill
      const billsForRoom = await DB.getBillsByRoom(proof.roomId);
      let bill = proof.billId ? await DB.getBill(proof.billId) : billsForRoom.find(b => b.status !== 'paid');

      if (!bill) {
        toast.warning('No unpaid bill found for this room. Payment record created.');
      } else {
        const cat = proof.category || 'general';
        bill.rentPaid = bill.rentPaid || 0;
        bill.waterPaid = bill.waterPaid || 0;
        bill.electricPaid = bill.electricPaid || 0;
        bill.wifiPaid = bill.wifiPaid || 0;

        if (cat === 'rent') bill.rentPaid += proof.amount;
        else if (cat === 'water') bill.waterPaid += proof.amount;
        else if (cat === 'electric') bill.electricPaid += proof.amount;
        else if (cat === 'wifi') bill.wifiPaid += proof.amount;
        else bill.paidAmount = (bill.paidAmount || 0) + proof.amount;

        bill.paidAmount = (bill.rentPaid || 0) + (bill.waterPaid || 0) + (bill.electricPaid || 0) + (bill.wifiPaid || 0);
        bill.status = bill.paidAmount >= bill.totalAmount ? 'paid' : 'partial';
        await DB.saveBill(bill);
      }

      // Record payment
      const paymentRecord = {
        billId: bill?.id || null,
        roomId: proof.roomId,
        tenantName: bill?.tenantName || `Room ${proof.roomId}`,
        category: proof.category || 'general',
        amount: proof.amount,
        date: proof.dateSubmitted ? proof.dateSubmitted.split('T')[0] : new Date().toISOString().split('T')[0],
        method: proof.method,
        reference: proof.refNumber,
        notes: 'Confirmed from tenant upload',
      };
      await DB.savePayment(paymentRecord);

      // Update proof status
      proof.status = 'approved';
      await DB.savePaymentProof(proof);

      toast.success(`Payment of ${formatCurrency(proof.amount)} for Room ${proof.roomId} confirmed!`);
      renderPayments(container);
    });
  });

  // Reject proof buttons
  container.querySelectorAll('.btn-reject-proof').forEach(btn => {
    btn.addEventListener('click', async () => {
      const proofId = Number(btn.dataset.proofId);
      const proof = await DB.getPaymentProof(proofId);
      if (proof) {
        proof.status = 'rejected';
        await DB.savePaymentProof(proof);
        toast.info('Payment proof marked as rejected');
        renderPayments(container);
      }
    });
  });

  // View receipt photo
  container.querySelectorAll('.btn-view-receipt').forEach(btn => {
    btn.addEventListener('click', () => {
      const imgSrc = btn.dataset.img;
      showModal({
        title: '🖼️ Tenant Uploaded Receipt',
        content: `<div style="text-align:center;"><img src="${imgSrc}" style="max-width:100%;max-height:70vh;border-radius:var(--radius-sm);border:1px solid var(--border-color);"></div>`,
        actions: [{ label: 'Close', class: 'btn-secondary', onClick: () => closeModal() }]
      });
    });
  });

  // New payment button
  container.querySelector('#btn-new-payment').addEventListener('click', () => {
    openPaymentForm(container, unpaidBills);
  });

  // Pay bill buttons
  container.querySelectorAll('.btn-pay-bill').forEach(btn => {
    btn.addEventListener('click', async () => {
      const bill = await DB.getBill(Number(btn.dataset.billId));
      if (bill) openPaymentFormForBill(container, bill);
    });
  });

  // Delete payment buttons
  container.querySelectorAll('.btn-delete-payment').forEach(btn => {
    btn.addEventListener('click', () => {
      const paymentId = Number(btn.dataset.paymentId);
      showConfirm({
        title: 'Delete Payment',
        message: 'Are you sure you want to delete this payment record? The associated bill category balances will be updated.',
        icon: '🗑️',
        onConfirm: async () => {
          const payment = await DB.getPayment(paymentId);
          if (payment && payment.billId) {
            const bill = await DB.getBill(payment.billId);
            if (bill) {
              // Revert category payment
              const cat = payment.category;
              if (cat === 'rent') bill.rentPaid = Math.max(0, (bill.rentPaid || 0) - payment.amount);
              else if (cat === 'water') bill.waterPaid = Math.max(0, (bill.waterPaid || 0) - payment.amount);
              else if (cat === 'electric') bill.electricPaid = Math.max(0, (bill.electricPaid || 0) - payment.amount);
              else if (cat === 'wifi') bill.wifiPaid = Math.max(0, (bill.wifiPaid || 0) - payment.amount);

              // Recalculate total paid
              bill.paidAmount = Math.max(0, (bill.paidAmount || 0) - payment.amount);
              bill.status = bill.paidAmount <= 0 ? 'unpaid' : bill.paidAmount >= bill.totalAmount ? 'paid' : 'partial';
              await DB.saveBill(bill);
            }
          }
          await DB.deletePayment(paymentId);
          toast.success('Payment deleted');
          renderPayments(container);
        }
      });
    });
  });
}

function getCategoryBadgeClass(category) {
  const map = {
    rent: 'badge-residential',
    water: 'badge-info',
    electric: 'badge-warning',
    wifi: 'badge-commercial',
    general: 'badge-success'
  };
  return map[category] || 'badge-default';
}

function getCategoryLabel(category) {
  const map = {
    rent: '🏠 Rent',
    water: '💧 Water',
    electric: '⚡ Electric',
    wifi: '📶 WiFi',
    general: '📜 General'
  };
  return map[category] || category || 'General';
}

function openPaymentForm(container, unpaidBills, presetCategory = 'general') {
  showModal({
    title: 'Record Separate Category Payment',
    content: `
      <div class="form-group">
        <label class="form-label">Select Bill *</label>
        <select class="form-select" id="input-bill-id">
          <option value="">— Select an unpaid bill —</option>
          ${unpaidBills.map(b => {
            const balance = (b.totalAmount || 0) - (b.paidAmount || 0);
            return `<option value="${b.id}">Room ${b.roomId} — ${getMonthYearLabel(b.month, b.year)} — Total Bal: ${formatCurrency(balance)}</option>`;
          }).join('')}
        </select>
      </div>
      <div class="form-group">
        <label class="form-label">Payment Category *</label>
        <select class="form-select" id="input-pay-category">
          <option value="general">📜 General / Entire Bill</option>
          <option value="rent">🏠 Room Rent</option>
          <option value="water">💧 Water Bill</option>
          <option value="electric">⚡ Electricity Bill</option>
          <option value="wifi">📶 WiFi Bill</option>
        </select>
        <div class="form-help" id="category-balance-hint">Select a bill to see remaining balances per item.</div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Amount (₱) *</label>
          <input type="number" class="form-input" id="input-pay-amount" min="0" step="0.01" placeholder="0.00">
        </div>
        <div class="form-group">
          <label class="form-label">Date</label>
          <input type="date" class="form-input" id="input-pay-date" value="${new Date().toISOString().split('T')[0]}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Payment Method</label>
          <select class="form-select" id="input-pay-method">
            <option value="Cash">Cash</option>
            <option value="GCash">GCash</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Maya">Maya</option>
            <option value="Check">Check</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Reference #</label>
          <input type="text" class="form-input" id="input-pay-ref" placeholder="e.g. GCash ref number">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Notes</label>
        <textarea class="form-textarea" id="input-pay-notes" rows="2" placeholder="Optional notes..."></textarea>
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: 'Record Payment', class: 'btn-primary',
        onClick: () => savePayment(container)
      }
    ],
    onMount: (body) => {
      const billSelect = body.querySelector('#input-bill-id');
      const catSelect = body.querySelector('#input-pay-category');
      const amountInput = body.querySelector('#input-pay-amount');
      const hintEl = body.querySelector('#category-balance-hint');

      if (presetCategory) catSelect.value = presetCategory;

      const updateAmountAndHint = async () => {
        const billId = Number(billSelect.value);
        if (!billId) {
          hintEl.textContent = 'Select a bill to see remaining balances per item.';
          return;
        }
        const bill = await DB.getBill(billId);
        if (!bill) return;

        const rentBal = Math.max(0, (bill.rent || 0) - (bill.rentPaid || 0));
        const waterBal = Math.max(0, (bill.waterBill || 0) - (bill.waterPaid || 0));
        const electricBal = Math.max(0, (bill.electricBill || 0) - (bill.electricPaid || 0));
        const wifiBal = Math.max(0, (bill.wifiBill || 0) - (bill.wifiPaid || 0));
        const totalBal = (bill.totalAmount || 0) - (bill.paidAmount || 0);

        const cat = catSelect.value;
        if (cat === 'rent') {
          amountInput.value = rentBal.toFixed(2);
          hintEl.textContent = `Remaining Rent Balance: ${formatCurrency(rentBal)}`;
        } else if (cat === 'water') {
          amountInput.value = waterBal.toFixed(2);
          hintEl.textContent = `Remaining Water Balance: ${formatCurrency(waterBal)}`;
        } else if (cat === 'electric') {
          amountInput.value = electricBal.toFixed(2);
          hintEl.textContent = `Remaining Electric Balance: ${formatCurrency(electricBal)}`;
        } else if (cat === 'wifi') {
          amountInput.value = wifiBal.toFixed(2);
          hintEl.textContent = `Remaining WiFi Balance: ${formatCurrency(wifiBal)}`;
        } else {
          amountInput.value = totalBal.toFixed(2);
          hintEl.textContent = `Rent: ${formatCurrency(rentBal)} | Water: ${formatCurrency(waterBal)} | Electric: ${formatCurrency(electricBal)} | WiFi: ${formatCurrency(wifiBal)}`;
        }
      };

      billSelect.addEventListener('change', updateAmountAndHint);
      catSelect.addEventListener('change', updateAmountAndHint);
    }
  });
}

function openPaymentFormForBill(container, bill, presetCategory = 'general') {
  const rentBal = Math.max(0, (bill.rent || 0) - (bill.rentPaid || 0));
  const waterBal = Math.max(0, (bill.waterBill || 0) - (bill.waterPaid || 0));
  const electricBal = Math.max(0, (bill.electricBill || 0) - (bill.electricPaid || 0));
  const wifiBal = Math.max(0, (bill.wifiBill || 0) - (bill.wifiPaid || 0));
  const totalBal = (bill.totalAmount || 0) - (bill.paidAmount || 0);

  showModal({
    title: `Pay Bill — Room ${bill.roomId}`,
    content: `
      <div style="margin-bottom:16px;padding:14px;background:rgba(255,255,255,0.03);border-radius:var(--radius-sm);">
        <div style="font-size:13px;color:var(--text-secondary);margin-bottom:6px;">
          ${getMonthYearLabel(bill.month, bill.year)} | ${escapeHTML(bill.tenantName)}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px;">
          <div>🏠 Rent Bal: <strong style="color:${rentBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'}">${formatCurrency(rentBal)}</strong></div>
          <div>💧 Water Bal: <strong style="color:${waterBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'}">${formatCurrency(waterBal)}</strong></div>
          <div>⚡ Electric Bal: <strong style="color:${electricBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'}">${formatCurrency(electricBal)}</strong></div>
          <div>📶 WiFi Bal: <strong style="color:${wifiBal > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'}">${formatCurrency(wifiBal)}</strong></div>
        </div>
      </div>
      <input type="hidden" id="input-bill-id" value="${bill.id}">
      <div class="form-group">
        <label class="form-label">Payment Category *</label>
        <select class="form-select" id="input-pay-category">
          <option value="general">📜 General / Entire Bill (${formatCurrency(totalBal)})</option>
          <option value="rent">🏠 Room Rent (${formatCurrency(rentBal)})</option>
          <option value="water">💧 Water Bill (${formatCurrency(waterBal)})</option>
          <option value="electric">⚡ Electricity Bill (${formatCurrency(electricBal)})</option>
          <option value="wifi">📶 WiFi Bill (${formatCurrency(wifiBal)})</option>
        </select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Amount (₱) *</label>
          <input type="number" class="form-input" id="input-pay-amount" value="${totalBal.toFixed(2)}" min="0" step="0.01">
        </div>
        <div class="form-group">
          <label class="form-label">Date</label>
          <input type="date" class="form-input" id="input-pay-date" value="${new Date().toISOString().split('T')[0]}">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Payment Method</label>
          <select class="form-select" id="input-pay-method">
            <option value="Cash">Cash</option>
            <option value="GCash">GCash</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Maya">Maya</option>
            <option value="Check">Check</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Reference #</label>
          <input type="text" class="form-input" id="input-pay-ref" placeholder="e.g. GCash ref number">
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Notes</label>
        <textarea class="form-textarea" id="input-pay-notes" rows="2" placeholder="Optional notes..."></textarea>
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: 'Record Payment', class: 'btn-primary',
        onClick: () => savePayment(container)
      }
    ],
    onMount: (body) => {
      const catSelect = body.querySelector('#input-pay-category');
      const amountInput = body.querySelector('#input-pay-amount');

      if (presetCategory) {
        catSelect.value = presetCategory;
        if (presetCategory === 'rent') amountInput.value = rentBal.toFixed(2);
        else if (presetCategory === 'water') amountInput.value = waterBal.toFixed(2);
        else if (presetCategory === 'electric') amountInput.value = electricBal.toFixed(2);
        else if (presetCategory === 'wifi') amountInput.value = wifiBal.toFixed(2);
      }

      catSelect.addEventListener('change', () => {
        const cat = catSelect.value;
        if (cat === 'rent') amountInput.value = rentBal.toFixed(2);
        else if (cat === 'water') amountInput.value = waterBal.toFixed(2);
        else if (cat === 'electric') amountInput.value = electricBal.toFixed(2);
        else if (cat === 'wifi') amountInput.value = wifiBal.toFixed(2);
        else amountInput.value = totalBal.toFixed(2);
      });
    }
  });
}

async function savePayment(container) {
  const billId = Number(document.getElementById('input-bill-id').value);
  const category = document.getElementById('input-pay-category').value;
  const amount = parseFloat(document.getElementById('input-pay-amount').value);
  const date = document.getElementById('input-pay-date').value;
  const method = document.getElementById('input-pay-method').value;
  const reference = document.getElementById('input-pay-ref').value.trim();
  const notes = document.getElementById('input-pay-notes').value.trim();

  if (!billId) {
    toast.error('Please select a bill');
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    toast.error('Please enter a valid amount');
    return;
  }

  const bill = await DB.getBill(billId);
  if (!bill) {
    toast.error('Bill not found');
    return;
  }

  // Save payment record with category
  const payment = {
    billId,
    roomId: bill.roomId,
    tenantId: bill.tenantId,
    tenantName: bill.tenantName,
    category,
    amount,
    date: date || new Date().toISOString().split('T')[0],
    method,
    reference,
    notes,
  };

  await DB.savePayment(payment);

  // Apply payment to specific bill category or allocate across categories
  bill.rentPaid = bill.rentPaid || 0;
  bill.waterPaid = bill.waterPaid || 0;
  bill.electricPaid = bill.electricPaid || 0;
  bill.wifiPaid = bill.wifiPaid || 0;

  if (category === 'rent') {
    bill.rentPaid = Math.min(bill.rent, bill.rentPaid + amount);
  } else if (category === 'water') {
    bill.waterPaid = Math.min(bill.waterBill, bill.waterPaid + amount);
  } else if (category === 'electric') {
    bill.electricPaid = Math.min(bill.electricBill, bill.electricPaid + amount);
  } else if (category === 'wifi') {
    bill.wifiPaid = Math.min(bill.wifiBill, bill.wifiPaid + amount);
  } else { // General / Full payment allocation
    let rem = amount;

    const rentNeed = Math.max(0, bill.rent - bill.rentPaid);
    const rentAlloc = Math.min(rem, rentNeed);
    bill.rentPaid += rentAlloc;
    rem -= rentAlloc;

    const waterNeed = Math.max(0, bill.waterBill - bill.waterPaid);
    const waterAlloc = Math.min(rem, waterNeed);
    bill.waterPaid += waterAlloc;
    rem -= waterAlloc;

    const electricNeed = Math.max(0, bill.electricBill - bill.electricPaid);
    const electricAlloc = Math.min(rem, electricNeed);
    bill.electricPaid += electricAlloc;
    rem -= electricAlloc;

    const wifiNeed = Math.max(0, bill.wifiBill - bill.wifiPaid);
    const wifiAlloc = Math.min(rem, wifiNeed);
    bill.wifiPaid += wifiAlloc;
  }

  // Recalculate total paid amount & overall status
  bill.paidAmount = (bill.rentPaid || 0) + (bill.waterPaid || 0) + (bill.electricPaid || 0) + (bill.wifiPaid || 0);

  if (bill.paidAmount >= bill.totalAmount) {
    bill.status = 'paid';
  } else if (bill.paidAmount > 0) {
    bill.status = 'partial';
  } else {
    bill.status = 'unpaid';
  }

  await DB.saveBill(bill);

  closeModal();
  toast.success(`Payment of ${formatCurrency(amount)} (${getCategoryLabel(category)}) recorded for Room ${bill.roomId}`);
  renderPayments(container);
}

// Global window trigger helper for opening payment modal from other pages
window.triggerPayBillModal = function(bill, category = 'general') {
  const container = document.getElementById('main-content');
  openPaymentFormForBill(container, bill, category);
};
