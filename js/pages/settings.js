import { DB } from '../db.js';
import { formatCurrency, downloadJSON, escapeHTML } from '../utils.js';
import { toast } from '../components/toast.js';
import { showModal, closeModal, showConfirm } from '../components/modal.js';

export async function renderSettings(container) {
  const settings = await DB.getSettings();
  const users = await DB.getUsers();

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Settings & User Management</h1>
      <p class="page-subtitle">Configure rates, building info, create user accounts, and manage system data</p>
    </div>

    <div class="grid-2">
      <div class="settings-section">
        <div class="settings-section-title">⚡ Utility Rates</div>
        <div class="settings-card">
          <div class="form-group">
            <label class="form-label">Water Rate (₱ per cubic meter)</label>
            <input type="number" class="form-input" id="input-water-rate" value="${settings.waterRate}" min="0" step="0.01">
            <div class="form-help">Applied to water consumption: usage × rate</div>
          </div>
          <div class="form-group">
            <label class="form-label">Electric Rate (₱ per kWh)</label>
            <input type="number" class="form-input" id="input-electric-rate" value="${settings.electricRate}" min="0" step="0.01">
            <div class="form-help">Applied to electricity consumption: usage × rate</div>
          </div>
          <div class="form-group">
            <label class="form-label">WiFi Rate (₱ per room/month)</label>
            <input type="number" class="form-input" id="input-wifi-rate" value="${settings.wifiRate}" min="0" step="1">
            <div class="form-help">Fixed monthly WiFi charge per room</div>
          </div>
          <button class="btn btn-primary mt-16" id="btn-save-rates">💾 Save Rates</button>
        </div>
      </div>

      <div class="settings-section">
        <div class="settings-section-title">🏢 Building Info</div>
        <div class="settings-card">
          <div class="form-group">
            <label class="form-label">Building Name</label>
            <input type="text" class="form-input" id="input-building-name" value="${settings.buildingName || ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Currency Symbol</label>
            <input type="text" class="form-input" id="input-currency" value="${settings.currency || '₱'}" maxlength="3">
          </div>
          <button class="btn btn-primary mt-16" id="btn-save-building">💾 Save Info</button>
        </div>
      </div>
    </div>

    <!-- User Accounts Management Section -->
    <div class="settings-section mt-24">
      <div class="settings-section-title" style="display:flex;justify-content:space-between;align-items:center;">
        <span>👥 User Accounts Management</span>
        <button class="btn btn-primary btn-sm" id="btn-create-user">+ Create New Account</button>
      </div>
      <div class="settings-card">
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Room Assigned</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td><strong>${escapeHTML(u.name)}</strong></td>
                  <td><code>${escapeHTML(u.username)}</code></td>
                  <td>
                    <span class="badge ${u.role === 'owner' ? 'badge-danger' : u.role === 'management' ? 'badge-warning' : 'badge-info'}">
                      ${u.role.toUpperCase()}
                    </span>
                  </td>
                  <td>${u.roomId ? `Room ${u.roomId}` : '—'}</td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-secondary btn-sm btn-edit-user" data-user-id="${u.id}">✏️ Edit</button>
                      ${u.role !== 'owner' ? `<button class="btn btn-ghost btn-sm btn-delete-user" data-user-id="${u.id}">🗑️</button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="settings-section mt-24">
      <div class="settings-section-title">💾 Data Management</div>
      <div class="settings-card">
        <p style="color:var(--text-secondary);font-size:14px;margin-bottom:16px;">
          Export your data as a JSON backup file, or import a previously exported backup.
          All data is stored locally in your browser.
        </p>
        <div class="data-action-btns">
          <button class="btn btn-secondary" id="btn-export">📤 Export Data</button>
          <label class="btn btn-secondary" style="cursor:pointer;">
            📥 Import Data
            <input type="file" id="btn-import" accept=".json" style="display:none;">
          </label>
          <button class="btn btn-danger" id="btn-clear-data">🗑️ Clear All Data</button>
        </div>
      </div>
    </div>

    <div class="settings-section mt-24">
      <div class="settings-section-title">ℹ️ About</div>
      <div class="settings-card">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;font-size:14px;">
          <div>
            <span style="color:var(--text-tertiary);">App Version:</span>
            <span style="font-weight:600;">1.0.0</span>
          </div>
          <div>
            <span style="color:var(--text-tertiary);">Storage:</span>
            <span style="font-weight:600;">IndexedDB (Local)</span>
          </div>
          <div>
            <span style="color:var(--text-tertiary);">Rooms:</span>
            <span style="font-weight:600;" id="stat-rooms">—</span>
          </div>
          <div>
            <span style="color:var(--text-tertiary);">Active Tenants:</span>
            <span style="font-weight:600;" id="stat-tenants">—</span>
          </div>
          <div>
            <span style="color:var(--text-tertiary);">Total Bills:</span>
            <span style="font-weight:600;" id="stat-bills">—</span>
          </div>
          <div>
            <span style="color:var(--text-tertiary);">Total Payments:</span>
            <span style="font-weight:600;" id="stat-payments">—</span>
          </div>
        </div>
      </div>
    </div>
  `;

  // Load stats
  loadStats();

  // Save rates
  container.querySelector('#btn-save-rates').addEventListener('click', async () => {
    const waterRate = parseFloat(document.getElementById('input-water-rate').value);
    const electricRate = parseFloat(document.getElementById('input-electric-rate').value);
    const wifiRate = parseFloat(document.getElementById('input-wifi-rate').value);

    if (isNaN(waterRate) || isNaN(electricRate) || isNaN(wifiRate)) {
      toast.error('Please enter valid rate values');
      return;
    }

    const current = await DB.getSettings();
    current.waterRate = waterRate;
    current.electricRate = electricRate;
    current.wifiRate = wifiRate;
    await DB.saveSettings(current);
    toast.success('Utility rates saved successfully');
  });

  // Create User Account
  container.querySelector('#btn-create-user')?.addEventListener('click', async () => {
    const rooms = await DB.getRooms();

    showModal({
      title: '👥 Create User Account',
      content: `
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input type="text" class="form-input" id="user-name" placeholder="e.g. Juan Dela Cruz" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Username *</label>
            <input type="text" class="form-input" id="user-username" placeholder="e.g. manager2 or tenant101" required>
          </div>
          <div class="form-group">
            <label class="form-label">Password *</label>
            <input type="password" class="form-input" id="user-password" placeholder="Set password" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Account Role *</label>
            <select class="form-select" id="user-role">
              <option value="management">📋 Management / Sub-Manager</option>
              <option value="tenant">🏠 Tenant</option>
            </select>
          </div>
          <div class="form-group" id="room-select-group">
            <label class="form-label">Assigned Room #</label>
            <select class="form-select" id="user-room">
              <option value="">— Select Room (for Tenant) —</option>
              ${rooms.map(r => `<option value="${r.id}">Room ${r.id}</option>`).join('')}
            </select>
          </div>
        </div>
      `,
      actions: [
        { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
        {
          label: 'Create Account', class: 'btn-primary',
          onClick: async () => {
            const name = document.getElementById('user-name').value.trim();
            const username = document.getElementById('user-username').value.trim().toLowerCase();
            const password = document.getElementById('user-password').value.trim();
            const role = document.getElementById('user-role').value;
            const roomId = document.getElementById('user-room').value;

            if (!name || !username || !password) {
              toast.error('Please complete all required fields');
              return;
            }

            const existingUsers = await DB.getUsers();
            if (existingUsers.some(u => u.username.toLowerCase() === username)) {
              toast.error('Username is already taken');
              return;
            }

            const newUser = {
              name,
              username,
              password,
              role,
              roomId: role === 'tenant' ? roomId : null,
              dateCreated: new Date().toISOString(),
            };

            await DB.saveUser(newUser);
            closeModal();
            toast.success(`Account for ${name} (${role.toUpperCase()}) created successfully!`);
            renderSettings(container);
          }
        }
      ]
    });
  });

  // Edit User Account
  container.querySelectorAll('.btn-edit-user').forEach(btn => {
    btn.addEventListener('click', async () => {
      const userId = Number(btn.dataset.userId);
      const user = await DB.getUserById ? await DB.getUserById(userId) : (await DB.getUsers()).find(u => u.id === userId);
      if (!user) return;
      const rooms = await DB.getRooms();

      showModal({
        title: `✏️ Edit User Account (${user.name})`,
        content: `
          <div class="form-group">
            <label class="form-label">Full Name *</label>
            <input type="text" class="form-input" id="edit-user-name" value="${escapeHTML(user.name)}" required>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Username *</label>
              <input type="text" class="form-input" id="edit-user-username" value="${escapeHTML(user.username)}" required>
            </div>
            <div class="form-group">
              <label class="form-label">New Password (leave blank to keep)</label>
              <input type="password" class="form-input" id="edit-user-password" placeholder="••••••••">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Account Role *</label>
              <select class="form-select" id="edit-user-role">
                <option value="owner" ${user.role === 'owner' ? 'selected' : ''}>👑 Owner</option>
                <option value="management" ${user.role === 'management' ? 'selected' : ''}>📋 Management / Sub-Manager</option>
                <option value="tenant" ${user.role === 'tenant' ? 'selected' : ''}>🏠 Tenant</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Assigned Room #</label>
              <select class="form-select" id="edit-user-room">
                <option value="">— Select Room (for Tenant) —</option>
                ${rooms.map(r => `<option value="${r.id}" ${user.roomId === r.id ? 'selected' : ''}>Room ${r.id}</option>`).join('')}
              </select>
            </div>
          </div>
        `,
        actions: [
          { label: 'Cancel', class: 'btn-secondary', onClick: () => closeModal() },
          {
            label: 'Save Changes', class: 'btn-primary',
            onClick: async () => {
              const name = document.getElementById('edit-user-name').value.trim();
              const username = document.getElementById('edit-user-username').value.trim().toLowerCase();
              const password = document.getElementById('edit-user-password').value.trim();
              const role = document.getElementById('edit-user-role').value;
              const roomId = document.getElementById('edit-user-room').value;

              if (!name || !username) {
                toast.error('Please enter Name and Username');
                return;
              }

              user.name = name;
              user.username = username;
              if (password) user.password = password;
              user.role = role;
              user.roomId = role === 'tenant' ? roomId : null;

              await DB.saveUser(user);
              closeModal();
              toast.success(`Account for ${name} updated successfully!`);
              renderSettings(container);
            }
          }
        ]
      });
    });
  });

  // Delete User Account
  container.querySelectorAll('.btn-delete-user').forEach(btn => {
    btn.addEventListener('click', async () => {
      const userId = Number(btn.dataset.userId);
      showConfirm({
        title: 'Delete User Account',
        message: 'Are you sure you want to delete this account? They will no longer be able to log in.',
        icon: '🗑️',
        onConfirm: async () => {
          await DB.deleteUser(userId);
          toast.success('User account deleted');
          renderSettings(container);
        }
      });
    });
  });

  // Save building info
  container.querySelector('#btn-save-building').addEventListener('click', async () => {
    const buildingName = document.getElementById('input-building-name').value.trim();
    const currency = document.getElementById('input-currency').value.trim() || '₱';

    const current = await DB.getSettings();
    current.buildingName = buildingName;
    current.currency = currency;
    await DB.saveSettings(current);
    toast.success('Building info saved');
  });

  // Export
  container.querySelector('#btn-export').addEventListener('click', async () => {
    const data = await DB.exportAll();
    const filename = `property-manager-backup-${new Date().toISOString().split('T')[0]}.json`;
    downloadJSON(data, filename);
    toast.success('Data exported successfully');
  });

  // Import
  container.querySelector('#btn-import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      showConfirm({
        title: 'Import Data',
        message: 'This will replace ALL existing data with the imported backup. Are you sure?',
        icon: '📥',
        confirmLabel: 'Import',
        confirmClass: 'btn-primary',
        onConfirm: async () => {
          await DB.importAll(data);
          toast.success('Data imported successfully');
          location.reload();
        }
      });
    } catch (err) {
      toast.error('Invalid JSON file');
    }
  });

  // Clear data
  container.querySelector('#btn-clear-data').addEventListener('click', () => {
    showConfirm({
      title: 'Clear All Data',
      message: 'This will permanently delete ALL data including rooms, tenants, bills, and payments. This cannot be undone!',
      icon: '🗑️',
      confirmLabel: 'Clear Everything',
      onConfirm: async () => {
        indexedDB.deleteDatabase('PropertyManagerDB');
        toast.success('All data cleared');
        setTimeout(() => location.reload(), 1000);
      }
    });
  });
}

async function loadStats() {
  try {
    const rooms = await DB.getRooms();
    const tenants = await DB.getActiveTenants();
    const bills = await DB.getBills();
    const payments = await DB.getPayments();

    document.getElementById('stat-rooms').textContent = rooms.length;
    document.getElementById('stat-tenants').textContent = tenants.length;
    document.getElementById('stat-bills').textContent = bills.length;
    document.getElementById('stat-payments').textContent = payments.length;
  } catch {}
}
