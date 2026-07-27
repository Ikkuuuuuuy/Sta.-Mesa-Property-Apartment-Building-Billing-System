// ============================================================
// tenantPortal.js — Tenant Portal (My Bills, Due Dates, KYC & Payment Uploads)
// ============================================================

import { DB } from '../db.js';
import { getCurrentUser } from '../auth.js';
import { formatCurrency, formatDate, getCurrentMonthYear, getMonthYearLabel, escapeHTML } from '../utils.js';
import { showModal, closeModal } from '../components/modal.js';
import { toast } from '../components/toast.js';

export async function renderTenantPortal(container) {
  const user = getCurrentUser();
  const roomId = user?.roomId || '101'; // Default or logged-in tenant's room

  const [room, tenant, bills, payments, kyc, settings, proofs, maintenance] = await Promise.all([
    DB.getRoom(roomId),
    DB.getTenantByRoom(roomId),
    DB.getBillsByRoom(roomId),
    DB.getPaymentsByRoom(roomId),
    DB.getKYC(roomId),
    DB.getSettings(),
    DB.getPaymentProofs(),
    DB.getMaintenanceRequests(),
  ]);

  const { month, year } = getCurrentMonthYear();
  const currentBill = bills.find(b => b.month === month && b.year === year);
  const myProofs = proofs.filter(p => p.roomId === roomId);
  const myMaint = maintenance.filter(m => m.roomId === roomId);

  // Due date calculation (default: 5th of every month)
  const dueDay = settings.dueDay || 5;
  const dueDate = new Date(year, month - 1, dueDay);
  const today = new Date();
  const timeDiff = dueDate.getTime() - today.getTime();
  const daysLeft = Math.ceil(timeDiff / (1000 * 3600 * 24));

  let dueBadge = '';
  if (daysLeft > 0) {
    dueBadge = `<span class="badge badge-info" style="font-size:13px;padding:6px 14px;">⏳ Due in ${daysLeft} day(s) (${formatDate(dueDate, 'short')})</span>`;
  } else if (daysLeft === 0) {
    dueBadge = `<span class="badge badge-warning" style="font-size:13px;padding:6px 14px;">⚠️ Due Today! (${formatDate(dueDate, 'short')})</span>`;
  } else {
    dueBadge = `<span class="badge badge-danger" style="font-size:13px;padding:6px 14px;">🚨 Overdue by ${Math.abs(daysLeft)} day(s)</span>`;
  }

  container.innerHTML = `
    <div class="page-header flex justify-between items-center">
      <div>
        <h1 class="page-title">Tenant Portal — Room ${roomId}</h1>
        <p class="page-subtitle">Welcome back, ${tenant ? escapeHTML(tenant.name) : user.name}!</p>
      </div>
      <div>${dueBadge}</div>
    </div>

    <!-- Current Month Bill Summary -->
    <div class="card mb-24 stagger-in">
      <div class="card-header">
        <h3 class="card-title">🧾 Current Bill — ${getMonthYearLabel(month, year)}</h3>
        <button class="btn btn-primary btn-sm" id="btn-tenant-pay">💳 Submit Payment Proof</button>
      </div>

      ${currentBill ? `
        <div class="bill-line-items">
          <div class="bill-line-item">
            <div>
              <div style="font-weight:600;">🏠 Monthly Rent</div>
              <div style="font-size:11px;color:var(--text-tertiary);">Fixed monthly rent</div>
            </div>
            <div class="item-value">${formatCurrency(currentBill.rent)}</div>
          </div>
          <div class="bill-line-item">
            <div>
              <div style="font-weight:600;">💧 Water Bill</div>
              <div style="font-size:11px;color:var(--text-tertiary);">
                Usage: ${(currentBill.waterUsage || 0).toFixed(2)} cu.m. @ ${formatCurrency(currentBill.waterRate || 40)}/cu.m.
              </div>
            </div>
            <div class="item-value">${formatCurrency(currentBill.waterBill)}</div>
          </div>
          <div class="bill-line-item">
            <div>
              <div style="font-weight:600;">⚡ Electric Bill</div>
              <div style="font-size:11px;color:var(--text-tertiary);">
                Usage: ${(currentBill.electricUsage || 0).toFixed(2)} kWh @ ${formatCurrency(currentBill.electricRate || 13)}/kWh
              </div>
            </div>
            <div class="item-value">${formatCurrency(currentBill.electricBill)}</div>
          </div>
          <div class="bill-line-item">
            <div>
              <div style="font-weight:600;">📶 WiFi Internet</div>
              <div style="font-size:11px;color:var(--text-tertiary);">Flat monthly rate</div>
            </div>
            <div class="item-value">${formatCurrency(currentBill.wifiBill)}</div>
          </div>
        </div>

        <div class="bill-total">
          <span class="total-label">Total Amount Due</span>
          <span class="total-value">${formatCurrency(currentBill.totalAmount)}</span>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding:12px;background:rgba(255,255,255,0.02);border-radius:var(--radius-sm);">
          <div>
            <span style="color:var(--text-secondary);">Paid So Far: </span>
            <span style="font-weight:600;color:var(--accent-success);">${formatCurrency(currentBill.paidAmount || 0)}</span>
            <span style="color:var(--text-secondary);margin-left:16px;">Remaining Balance: </span>
            <span style="font-weight:600;color:${(currentBill.totalAmount - currentBill.paidAmount) > 0 ? 'var(--accent-danger)' : 'var(--accent-success)'};">
              ${formatCurrency(currentBill.totalAmount - (currentBill.paidAmount || 0))}
            </span>
          </div>
          <span class="badge ${currentBill.status === 'paid' ? 'badge-success' : currentBill.status === 'partial' ? 'badge-warning' : 'badge-danger'}">${currentBill.status}</span>
        </div>
      ` : `
        <div class="empty-state" style="padding:20px;">
          <div class="empty-text">No bill generated for this month yet. Check back soon!</div>
        </div>
      `}
    </div>

    <!-- Grid for KYC & Pending Uploads -->
    <div class="grid-2 mt-24">
      <!-- KYC Section -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🪪 Identity Verification (KYC)</h3>
          <span class="badge ${kyc && kyc.status === 'verified' ? 'badge-success' : kyc ? 'badge-warning' : 'badge-danger'}">
            ${kyc ? kyc.status.toUpperCase() : 'NOT SUBMITTED'}
          </span>
        </div>

        ${kyc ? `
          <div style="font-size:14px;display:flex;flex-direction:column;gap:8px;">
            <div><strong>ID Type:</strong> ${escapeHTML(kyc.idType)}</div>
            <div><strong>ID Number:</strong> ${escapeHTML(kyc.idNumber)}</div>
            <div><strong>Emergency Contact:</strong> ${escapeHTML(kyc.emergencyContact)} (${escapeHTML(kyc.emergencyPhone)})</div>
            ${kyc.idPhoto ? `<img src="${kyc.idPhoto}" alt="ID Photo" style="max-width:100%;max-height:160px;border-radius:var(--radius-sm);margin-top:8px;border:1px solid var(--border-color);">` : ''}
            <button class="btn btn-secondary btn-sm mt-12" id="btn-update-kyc">✏️ Update ID Info</button>
          </div>
        ` : `
          <div style="text-align:center;padding:16px;">
            <p style="font-size:13px;color:var(--text-secondary);margin-bottom:12px;">Please upload a valid photo ID and emergency contact info for property management records.</p>
            <button class="btn btn-primary btn-sm" id="btn-update-kyc">🪪 Submit Valid ID</button>
          </div>
        `}
      </div>

      <!-- Maintenance Requests -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🛠️ Maintenance Requests</h3>
          <button class="btn btn-secondary btn-sm" id="btn-new-maint">+ Report Issue</button>
        </div>

        ${myMaint.length > 0 ? `
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${myMaint.map(m => `
              <div style="padding:10px;background:rgba(255,255,255,0.02);border-radius:var(--radius-sm);display:flex;justify-content:space-between;align-items:center;">
                <div>
                  <div style="font-weight:600;font-size:14px;">${escapeHTML(m.issueTitle)}</div>
                  <div style="font-size:11px;color:var(--text-tertiary);">${formatDate(m.dateSubmitted, 'short')}</div>
                </div>
                <span class="badge ${m.status === 'resolved' ? 'badge-success' : m.status === 'in_progress' ? 'badge-warning' : 'badge-danger'}">${m.status}</span>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="empty-state" style="padding:20px;">
            <div class="empty-text">No maintenance issues reported.</div>
          </div>
        `}
      </div>
    </div>

    <!-- Submitted Payment Receipts Queue -->
    <div class="card mt-24">
      <div class="card-header">
        <h3 class="card-title">📤 My Submitted Payment Proofs</h3>
      </div>
      ${myProofs.length > 0 ? `
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Ref #</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${myProofs.map(p => `
                <tr>
                  <td>${formatDate(p.dateSubmitted, 'short')}</td>
                  <td><span class="badge badge-default">${p.category ? p.category.toUpperCase() : 'GENERAL'}</span></td>
                  <td class="td-amount" style="color:var(--accent-success);">${formatCurrency(p.amount)}</td>
                  <td>${escapeHTML(p.method)}</td>
                  <td>${escapeHTML(p.refNumber || '—')}</td>
                  <td><span class="badge ${p.status === 'approved' ? 'badge-success' : p.status === 'rejected' ? 'badge-danger' : 'badge-warning'}">${p.status}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state" style="padding:20px;">
          <div class="empty-text">No payment receipts submitted yet.</div>
        </div>
      `}
    </div>
  `;

  // Submit payment proof button
  container.querySelector('#btn-tenant-pay')?.addEventListener('click', () => {
    openSubmitPaymentProofModal(roomId, currentBill);
  });

  // Update KYC button
  container.querySelectorAll('#btn-update-kyc').forEach(btn => {
    btn.addEventListener('click', () => {
      openKYCModal(roomId, kyc);
    });
  });

  // Report maintenance issue
  container.querySelector('#btn-new-maint')?.addEventListener('click', () => {
    openMaintenanceModal(roomId, user);
  });
}

function openSubmitPaymentProofModal(roomId, currentBill) {
  showModal({
    title: 'Upload Payment Receipt / Proof',
    content: `
      <div class="form-group">
        <label class="form-label">Payment Category</label>
        <select class="form-select" id="proof-category">
          <option value="general">📜 General / Entire Bill</option>
          <option value="rent">🏠 Room Rent</option>
          <option value="water">💧 Water Bill</option>
          <option value="electric">⚡ Electricity Bill</option>
          <option value="wifi">📶 WiFi Bill</option>
        </select>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Amount Paid (₱) *</label>
          <input type="number" class="form-input" id="proof-amount" value="${currentBill ? (currentBill.totalAmount - (currentBill.paidAmount || 0)).toFixed(2) : ''}" min="0" step="0.01" required>
        </div>
        <div class="form-group">
          <label class="form-label">Payment Method *</label>
          <select class="form-select" id="proof-method">
            <option value="GCash">GCash</option>
            <option value="Maya">Maya</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cash">Cash</option>
          </select>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">GCash / Reference Number *</label>
        <input type="text" class="form-input" id="proof-ref" placeholder="e.g. 10023948291" required>
      </div>
      <div class="form-group">
        <label class="form-label">Upload Receipt Screenshot (Optional)</label>
        <input type="file" class="form-input" id="proof-file" accept="image/*">
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: 'Submit Proof', class: 'btn-primary',
        onClick: async () => {
          const amount = parseFloat(document.getElementById('proof-amount').value);
          const method = document.getElementById('proof-method').value;
          const refNumber = document.getElementById('proof-ref').value.trim();
          const category = document.getElementById('proof-category').value;
          const fileInput = document.getElementById('proof-file');

          if (isNaN(amount) || amount <= 0 || !refNumber) {
            toast.error('Please enter a valid amount and reference number');
            return;
          }

          let receiptPhoto = null;
          if (fileInput.files && fileInput.files[0]) {
            receiptPhoto = await fileToBase64(fileInput.files[0]);
          }

          const proof = {
            roomId,
            billId: currentBill?.id || null,
            amount,
            method,
            refNumber,
            category,
            receiptPhoto,
            status: 'pending',
            dateSubmitted: new Date().toISOString(),
          };

          await DB.savePaymentProof(proof);
          closeModal();
          toast.success('Payment proof submitted! Management will review and confirm shortly.');
          location.reload();
        }
      }
    ]
  });
}

function openKYCModal(roomId, existingKYC) {
  showModal({
    title: '🪪 Upload Valid ID & Emergency Contact (KYC)',
    content: `
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Valid ID Type *</label>
          <select class="form-select" id="kyc-id-type">
            <option value="Passport" ${existingKYC?.idType === 'Passport' ? 'selected' : ''}>Passport</option>
            <option value="Driver License" ${existingKYC?.idType === 'Driver License' ? 'selected' : ''}>Driver's License</option>
            <option value="UMID / SSS" ${existingKYC?.idType === 'UMID / SSS' ? 'selected' : ''}>UMID / SSS</option>
            <option value="PhilHealth" ${existingKYC?.idType === 'PhilHealth' ? 'selected' : ''}>PhilHealth</option>
            <option value="Voter ID" ${existingKYC?.idType === 'Voter ID' ? 'selected' : ''}>Voter's ID</option>
            <option value="National ID" ${existingKYC?.idType === 'National ID' ? 'selected' : ''}>Philippine National ID</option>
            <option value="Other" ${existingKYC?.idType === 'Other' ? 'selected' : ''}>Other Valid ID</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">ID Number *</label>
          <input type="text" class="form-input" id="kyc-id-num" value="${existingKYC?.idNumber || ''}" placeholder="e.g. N01-12-345678" required>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Emergency Contact Name *</label>
          <input type="text" class="form-input" id="kyc-contact-name" value="${existingKYC?.emergencyContact || ''}" placeholder="Full Name" required>
        </div>
        <div class="form-group">
          <label class="form-label">Emergency Contact Phone *</label>
          <input type="text" class="form-input" id="kyc-contact-phone" value="${existingKYC?.emergencyPhone || ''}" placeholder="09171234567" required>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Upload Photo ID (Front / Back Image)</label>
        <input type="file" class="form-input" id="kyc-file" accept="image/*">
        ${existingKYC?.idPhoto ? `<div style="font-size:11px;color:var(--accent-success);margin-top:4px;">✓ Photo ID already uploaded</div>` : ''}
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: 'Save KYC Details', class: 'btn-primary',
        onClick: async () => {
          const idType = document.getElementById('kyc-id-type').value;
          const idNumber = document.getElementById('kyc-id-num').value.trim();
          const emergencyContact = document.getElementById('kyc-contact-name').value.trim();
          const emergencyPhone = document.getElementById('kyc-contact-phone').value.trim();
          const fileInput = document.getElementById('kyc-file');

          if (!idNumber || !emergencyContact || !emergencyPhone) {
            toast.error('Please complete all required fields');
            return;
          }

          let idPhoto = existingKYC?.idPhoto || null;
          if (fileInput.files && fileInput.files[0]) {
            idPhoto = await fileToBase64(fileInput.files[0]);
          }

          const kycData = {
            roomId,
            idType,
            idNumber,
            emergencyContact,
            emergencyPhone,
            idPhoto,
            status: 'pending',
            dateUpdated: new Date().toISOString(),
          };

          await DB.saveKYC(kycData);
          closeModal();
          toast.success('KYC details saved successfully!');
          location.reload();
        }
      }
    ]
  });
}

function openMaintenanceModal(roomId, user) {
  showModal({
    title: '🛠️ Report Maintenance Issue',
    content: `
      <div class="form-group">
        <label class="form-label">Issue Title *</label>
        <input type="text" class="form-input" id="maint-title" placeholder="e.g. Water leak in bathroom, WiFi low speed" required>
      </div>
      <div class="form-group">
        <label class="form-label">Description & Details</label>
        <textarea class="form-textarea" id="maint-desc" rows="3" placeholder="Describe the issue..."></textarea>
      </div>
      <div class="form-group">
        <label class="form-label">Priority</label>
        <select class="form-select" id="maint-priority">
          <option value="normal">Normal</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: 'Submit Ticket', class: 'btn-primary',
        onClick: async () => {
          const issueTitle = document.getElementById('maint-title').value.trim();
          const description = document.getElementById('maint-desc').value.trim();
          const priority = document.getElementById('maint-priority').value;

          if (!issueTitle) {
            toast.error('Please enter an issue title');
            return;
          }

          const req = {
            roomId,
            tenantName: user.name,
            issueTitle,
            description,
            priority,
            status: 'pending',
            dateSubmitted: new Date().toISOString(),
          };

          await DB.saveMaintenanceRequest(req);
          closeModal();
          toast.success('Maintenance ticket submitted');
          location.reload();
        }
      }
    ]
  });
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}
