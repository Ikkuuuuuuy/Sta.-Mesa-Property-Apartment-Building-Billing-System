// ============================================================
// dashboard.js — Dashboard Page
// ============================================================

import { DB } from '../db.js';
import { formatCurrency, getCurrentMonthYear, getMonthYearLabel, animateValue } from '../utils.js';
import { router } from '../router.js';

export async function renderDashboard(container) {
  const { month, year } = getCurrentMonthYear();
  const [rooms, tenants, bills, payments, settings] = await Promise.all([
    DB.getRooms(), DB.getActiveTenants(), DB.getBills(), DB.getPayments(), DB.getSettings()
  ]);

  const monthBills = bills.filter(b => b.month === month && b.year === year);
  const totalBilled = monthBills.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
  const totalPaid = monthBills.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  const outstanding = totalBilled - totalPaid;
  const occupiedRooms = rooms.filter(r => r.status === 'occupied').length;
  const occupancyRate = rooms.length > 0 ? Math.round((occupiedRooms / rooms.length) * 100) : 0;
  const overdueCount = monthBills.filter(b => b.status === 'unpaid' || b.status === 'partial').length;

  // Recent payments
  const recentPayments = [...payments].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  // Alerts
  const alerts = [];
  const vacantRooms = rooms.filter(r => r.status === 'vacant');
  if (vacantRooms.length > 0) {
    alerts.push({ type: 'info', icon: '🏠', message: `${vacantRooms.length} vacant room(s): ${vacantRooms.map(r => r.id).join(', ')}` });
  }
  if (overdueCount > 0) {
    alerts.push({ type: 'danger', icon: '⚠️', message: `${overdueCount} unpaid/partial bill(s) for ${getMonthYearLabel(month, year)}` });
  }
  if (monthBills.length === 0 && tenants.length > 0) {
    alerts.push({ type: 'warning', icon: '🧾', message: `No bills generated yet for ${getMonthYearLabel(month, year)}` });
  }

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Dashboard</h1>
      <p class="page-subtitle">${getMonthYearLabel(month, year)} Overview</p>
    </div>

    ${alerts.length > 0 ? `
      <div class="dashboard-alerts stagger-in">
        ${alerts.map(a => `
          <div class="alert-item alert-${a.type}">
            <span>${a.icon}</span>
            <span>${a.message}</span>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <div class="kpi-grid stagger-in">
      <div class="kpi-card kpi-revenue">
        <div class="kpi-icon">💰</div>
        <div class="kpi-label">Total Billed This Month</div>
        <div class="kpi-value" id="kpi-revenue">${formatCurrency(0)}</div>
        <div class="kpi-sub">${monthBills.length} bill(s) generated</div>
      </div>

      <div class="kpi-card kpi-outstanding">
        <div class="kpi-icon">📋</div>
        <div class="kpi-label">Outstanding Balance</div>
        <div class="kpi-value" id="kpi-outstanding">${formatCurrency(0)}</div>
        <div class="kpi-sub">${overdueCount} unpaid bill(s)</div>
      </div>

      <div class="kpi-card kpi-occupancy">
        <div class="kpi-icon">🏠</div>
        <div class="kpi-label">Occupancy Rate</div>
        <div class="kpi-value" id="kpi-occupancy">${occupancyRate}%</div>
        <div class="kpi-sub">${occupiedRooms} of ${rooms.length} rooms occupied</div>
      </div>

      <div class="kpi-card kpi-overdue">
        <div class="kpi-icon">⚠️</div>
        <div class="kpi-label">Overdue</div>
        <div class="kpi-value">${overdueCount}</div>
        <div class="kpi-sub">room(s) with pending payments</div>
      </div>
    </div>

    <div class="grid-2 mt-24">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Quick Actions</h3>
        </div>
        <div class="quick-actions">
          <button class="quick-action-btn" onclick="location.hash='#/billing'">
            <span class="qa-icon" style="background:rgba(0,212,170,0.1);color:var(--accent-primary);">🧾</span>
            <span>Generate Bills</span>
          </button>
          <button class="quick-action-btn" onclick="location.hash='#/meters'">
            <span class="qa-icon" style="background:rgba(56,189,248,0.1);color:var(--accent-info);">⚡</span>
            <span>Enter Readings</span>
          </button>
          <button class="quick-action-btn" onclick="location.hash='#/payments'">
            <span class="qa-icon" style="background:rgba(34,197,94,0.1);color:var(--accent-success);">💰</span>
            <span>Record Payment</span>
          </button>
          <button class="quick-action-btn" onclick="location.hash='#/rooms'">
            <span class="qa-icon" style="background:rgba(99,102,241,0.1);color:var(--accent-secondary);">🏠</span>
            <span>Manage Rooms</span>
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Recent Payments</h3>
          <a href="#/payments" class="btn btn-ghost btn-sm">View All →</a>
        </div>
        ${recentPayments.length > 0 ? `
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Method</th>
                </tr>
              </thead>
              <tbody>
                ${recentPayments.map(p => `
                  <tr>
                    <td class="td-room">${p.roomId || '—'}</td>
                    <td class="td-amount">${formatCurrency(p.amount)}</td>
                    <td>${new Date(p.date).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}</td>
                    <td><span class="badge badge-default">${p.method || 'Cash'}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="empty-state" style="padding:30px;">
            <div class="empty-icon">💰</div>
            <div class="empty-text">No payments recorded yet</div>
          </div>
        `}
      </div>
    </div>

    <div class="card mt-24">
      <div class="card-header">
        <h3 class="card-title">Room Overview</h3>
        <a href="#/rooms" class="btn btn-ghost btn-sm">Manage →</a>
      </div>
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Room</th>
              <th>Floor</th>
              <th>Type</th>
              <th>Status</th>
              <th>Tenant</th>
              <th>Monthly Rent</th>
            </tr>
          </thead>
          <tbody>
            ${rooms.map(room => {
              const tenant = tenants.find(t => t.roomId === room.id);
              return `
                <tr>
                  <td class="td-room">${room.id}</td>
                  <td>${room.floor === 1 ? '1st' : room.floor === 2 ? '2nd' : '3rd'} Floor</td>
                  <td><span class="badge badge-${room.type === 'commercial' ? 'commercial' : 'residential'}">${room.type === 'commercial' ? 'Commercial' : 'Residential'}</span></td>
                  <td><span class="badge ${room.status === 'occupied' ? 'badge-success' : 'badge-danger'}">${room.status === 'occupied' ? 'Occupied' : 'Vacant'}</span></td>
                  <td>${tenant ? tenant.name : '<span style="color:var(--text-tertiary)">—</span>'}</td>
                  <td class="td-amount">${formatCurrency(room.monthlyRent)}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Animate KPI values
  setTimeout(() => {
    const revenueEl = document.getElementById('kpi-revenue');
    const outstandingEl = document.getElementById('kpi-outstanding');
    if (revenueEl) animateValue(revenueEl, 0, totalBilled, 1000);
    if (outstandingEl) animateValue(outstandingEl, 0, outstanding, 1000);
  }, 200);
}
