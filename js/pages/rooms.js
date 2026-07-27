// ============================================================
// rooms.js — Room & Tenant Management Page
// ============================================================

import { DB } from '../db.js';
import { formatCurrency, formatDate, escapeHTML, getFloorLabel, getRoomTypeLabel } from '../utils.js';
import { showModal, closeModal, showConfirm } from '../components/modal.js';
import { toast } from '../components/toast.js';

export async function renderRooms(container) {
  const [rooms, tenants] = await Promise.all([DB.getRooms(), DB.getActiveTenants()]);

  const floors = [1, 2, 3];

  container.innerHTML = `
    <div class="page-header flex justify-between items-center">
      <div>
        <h1 class="page-title">Rooms & Tenants</h1>
        <p class="page-subtitle">Manage your ${rooms.length} rooms across ${floors.length} floors</p>
      </div>
    </div>

    <div class="action-bar">
      <div class="filter-pills">
        <button class="filter-pill active" data-filter="all">All (${rooms.length})</button>
        <button class="filter-pill" data-filter="occupied">Occupied (${rooms.filter(r => r.status === 'occupied').length})</button>
        <button class="filter-pill" data-filter="vacant">Vacant (${rooms.filter(r => r.status === 'vacant').length})</button>
        <button class="filter-pill" data-filter="commercial">Commercial (${rooms.filter(r => r.type === 'commercial').length})</button>
        <button class="filter-pill" data-filter="residential">Residential (${rooms.filter(r => r.type === 'residential').length})</button>
      </div>
    </div>

    <div id="rooms-content">
      ${floors.map(floor => {
        const floorRooms = rooms.filter(r => r.floor === floor);
        return `
          <div class="floor-section" data-floor="${floor}">
            <div class="floor-title">
              <span class="floor-icon">${floor === 1 ? '🏬' : '🏠'}</span>
              ${getFloorLabel(floor)}
              <span class="floor-count">${floorRooms.length} rooms</span>
            </div>
            <div class="room-grid stagger-in">
              ${floorRooms.map(room => {
                const tenant = tenants.find(t => t.roomId === room.id);
                return `
                  <div class="room-card ${room.status}" data-room-id="${room.id}" data-type="${room.type}">
                    <div class="room-status-dot"></div>
                    <div class="room-id">${room.id}</div>
                    <div class="room-type">
                      <span class="badge badge-${room.type === 'commercial' ? 'commercial' : 'residential'}">
                        ${getRoomTypeLabel(room.type)}
                      </span>
                    </div>
                    <div class="room-tenant">${tenant ? escapeHTML(tenant.name) : 'No tenant'}</div>
                    <div class="room-rent">${formatCurrency(room.monthlyRent)}/mo</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Filter pills
  container.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      container.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const filter = pill.dataset.filter;
      filterRooms(container, filter);
    });
  });

  // Room card clicks
  container.querySelectorAll('.room-card').forEach(card => {
    card.addEventListener('click', () => {
      openRoomDetail(card.dataset.roomId);
    });
  });
}

function filterRooms(container, filter) {
  container.querySelectorAll('.room-card').forEach(card => {
    const status = card.classList.contains('occupied') ? 'occupied' : 'vacant';
    const type = card.dataset.type;
    let show = filter === 'all' || filter === status || filter === type;
    card.style.display = show ? '' : 'none';
  });
}

async function openRoomDetail(roomId) {
  const room = await DB.getRoom(roomId);
  if (!room) return;
  const tenant = await DB.getTenantByRoom(roomId);
  const kyc = await DB.getKYC(roomId);

  showModal({
    title: `Room ${room.id}`,
    size: 'lg',
    content: `
      <div class="form-row mb-24">
        <div>
          <span class="badge badge-${room.type === 'commercial' ? 'commercial' : 'residential'}" style="font-size:13px;padding:4px 12px;">
            ${getRoomTypeLabel(room.type)}
          </span>
          <span class="badge ${room.status === 'occupied' ? 'badge-success' : 'badge-danger'}" style="font-size:13px;padding:4px 12px;margin-left:6px;">
            ${room.status === 'occupied' ? 'Occupied' : 'Vacant'}
          </span>
        </div>
        <div style="text-align:right;">
          <div style="font-size:12px;color:var(--text-tertiary);">Monthly Rent</div>
          <div style="font-size:22px;font-weight:700;color:var(--accent-primary);">${formatCurrency(room.monthlyRent)}</div>
        </div>
      </div>

      <div style="display:flex;gap:12px;margin-bottom:20px;">
        <button class="btn btn-primary btn-sm" id="btn-edit-rent">✏️ Edit Rent</button>
        ${tenant ? `<button class="btn btn-danger btn-sm" id="btn-remove-tenant">Remove Tenant</button>` : `<button class="btn btn-success btn-sm" id="btn-add-tenant">+ Add Tenant</button>`}
      </div>

      ${tenant ? `
        <div class="card" style="background:rgba(255,255,255,0.02);margin-bottom:16px;">
          <h4 style="font-size:14px;font-weight:600;margin-bottom:12px;color:var(--text-secondary);">Current Tenant</h4>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
            <div>
              <div style="font-size:11px;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.06em;">Name</div>
              <div style="font-size:15px;font-weight:600;">${escapeHTML(tenant.name)}</div>
            </div>
            <div>
              <div style="font-size:11px;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.06em;">Contact</div>
              <div style="font-size:15px;">${escapeHTML(tenant.contact || '—')}</div>
            </div>
            <div>
              <div style="font-size:11px;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.06em;">Email</div>
              <div style="font-size:15px;">${escapeHTML(tenant.email || '—')}</div>
            </div>
            <div>
              <div style="font-size:11px;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.06em;">Move-in Date</div>
              <div style="font-size:15px;">${formatDate(tenant.moveInDate, 'long')}</div>
            </div>
            <div>
              <div style="font-size:11px;color:var(--text-tertiary);text-transform:uppercase;letter-spacing:0.06em;">Deposit</div>
              <div style="font-size:15px;font-weight:600;color:var(--accent-primary);">${formatCurrency(tenant.deposit)}</div>
            </div>
          </div>
        </div>

        <!-- KYC Card -->
        <div class="card" style="background:rgba(255,255,255,0.02);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h4 style="font-size:14px;font-weight:600;color:var(--text-secondary);">🪪 Identity Verification (KYC) Records</h4>
            <span class="badge ${kyc ? 'badge-success' : 'badge-warning'}">${kyc ? (kyc.status || 'VERIFIED').toUpperCase() : 'NO ID RECORD'}</span>
          </div>

          ${kyc ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;font-size:13px;margin-bottom:10px;">
              <div><strong>ID Type:</strong> ${escapeHTML(kyc.idType)}</div>
              <div><strong>ID Number:</strong> ${escapeHTML(kyc.idNumber)}</div>
              <div style="grid-column: span 2;"><strong>Emergency Contact:</strong> ${escapeHTML(kyc.emergencyContact)} (${escapeHTML(kyc.emergencyPhone)})</div>
            </div>
            ${kyc.idPhoto ? `
              <button class="btn btn-secondary btn-sm" id="btn-view-kyc-photo">🖼️ View Uploaded Photo ID File</button>
            ` : `<div style="font-size:12px;color:var(--text-tertiary);">No photo ID image attached.</div>`}
          ` : `
            <div style="font-size:12px;color:var(--text-tertiary);">Tenant has not submitted their KYC photo ID yet.</div>
          `}
        </div>
      ` : `
        <div class="empty-state" style="padding:30px;">
          <div class="empty-icon">🏠</div>
          <div class="empty-title">No Tenant</div>
          <div class="empty-text">This room is currently vacant. Add a tenant to start billing.</div>
        </div>
      `}
    `,
    onMount: (body) => {
      // View Photo ID modal
      body.querySelector('#btn-view-kyc-photo')?.addEventListener('click', () => {
        showModal({
          title: `🪪 Photo ID File — Room ${roomId}`,
          content: `<div style="text-align:center;"><img src="${kyc.idPhoto}" style="max-width:100%;max-height:70vh;border-radius:var(--radius-sm);border:1px solid var(--border-color);"></div>`,
          actions: [{ label: 'Close', class: 'btn-secondary', onClick: () => closeModal() }]
        });
      });
      // Edit Rent
      const editRentBtn = body.querySelector('#btn-edit-rent');
      if (editRentBtn) {
        editRentBtn.addEventListener('click', () => {
          closeModal();
          openEditRent(roomId, room.monthlyRent);
        });
      }

      // Add Tenant
      const addTenantBtn = body.querySelector('#btn-add-tenant');
      if (addTenantBtn) {
        addTenantBtn.addEventListener('click', () => {
          closeModal();
          openAddTenant(roomId);
        });
      }

      // Remove Tenant
      const removeTenantBtn = body.querySelector('#btn-remove-tenant');
      if (removeTenantBtn) {
        removeTenantBtn.addEventListener('click', () => {
          closeModal();
          showConfirm({
            title: 'Remove Tenant',
            message: `Are you sure you want to remove ${tenant.name} from Room ${roomId}? This will mark the room as vacant.`,
            icon: '🚪',
            confirmLabel: 'Remove',
            confirmClass: 'btn-danger',
            onConfirm: async () => {
              tenant.active = false;
              await DB.saveTenant(tenant);
              room.status = 'vacant';
              await DB.saveRoom(room);
              toast.success(`${tenant.name} removed from Room ${roomId}`);
              location.hash = '#/rooms';
              setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 50);
            }
          });
        });
      }
    }
  });
}

function openEditRent(roomId, currentRent) {
  showModal({
    title: `Edit Rent — Room ${roomId}`,
    content: `
      <div class="form-group">
        <label class="form-label">Monthly Rent (₱)</label>
        <input type="number" class="form-input" id="input-rent" value="${currentRent}" min="0" step="100">
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: 'Save', class: 'btn-primary',
        onClick: async () => {
          const newRent = parseFloat(document.getElementById('input-rent').value);
          if (isNaN(newRent) || newRent < 0) {
            toast.error('Please enter a valid rent amount');
            return;
          }
          const room = await DB.getRoom(roomId);
          room.monthlyRent = newRent;
          await DB.saveRoom(room);
          closeModal();
          toast.success(`Rent for Room ${roomId} updated to ${formatCurrency(newRent)}`);
          location.hash = '#/rooms';
          setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 50);
        }
      }
    ]
  });
}

function openAddTenant(roomId) {
  showModal({
    title: `Add Tenant — Room ${roomId}`,
    content: `
      <div class="form-group">
        <label class="form-label">Full Name *</label>
        <input type="text" class="form-input" id="input-tenant-name" placeholder="e.g. Juan Dela Cruz" required>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Contact Number</label>
          <input type="text" class="form-input" id="input-tenant-contact" placeholder="e.g. 09171234567">
        </div>
        <div class="form-group">
          <label class="form-label">Email</label>
          <input type="email" class="form-input" id="input-tenant-email" placeholder="e.g. juan@email.com">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Move-in Date</label>
          <input type="date" class="form-input" id="input-tenant-movein" value="${new Date().toISOString().split('T')[0]}">
        </div>
        <div class="form-group">
          <label class="form-label">Deposit (₱)</label>
          <input type="number" class="form-input" id="input-tenant-deposit" value="0" min="0" step="100">
        </div>
      </div>
    `,
    actions: [
      { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
      {
        label: 'Add Tenant', class: 'btn-primary',
        onClick: async () => {
          const name = document.getElementById('input-tenant-name').value.trim();
          if (!name) {
            toast.error('Please enter the tenant\'s name');
            return;
          }

          const tenant = {
            roomId,
            name,
            contact: document.getElementById('input-tenant-contact').value.trim(),
            email: document.getElementById('input-tenant-email').value.trim(),
            moveInDate: document.getElementById('input-tenant-movein').value,
            deposit: parseFloat(document.getElementById('input-tenant-deposit').value) || 0,
            active: true,
          };

          await DB.saveTenant(tenant);

          const room = await DB.getRoom(roomId);
          room.status = 'occupied';
          await DB.saveRoom(room);

          closeModal();
          toast.success(`${name} added to Room ${roomId}`);
          location.hash = '#/rooms';
          setTimeout(() => window.dispatchEvent(new HashChangeEvent('hashchange')), 50);
        }
      }
    ]
  });
}
