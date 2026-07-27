// ============================================================
// reports.js — Reports & Summary Page
// ============================================================

import { DB } from '../db.js';
import { formatCurrency, MONTHS, MONTH_SHORT, getCurrentMonthYear, getMonthYearLabel, getPreviousMonthYear } from '../utils.js';

export async function renderReports(container) {
  const [bills, payments, rooms, tenants] = await Promise.all([
    DB.getBills(), DB.getPayments(), DB.getRooms(), DB.getActiveTenants()
  ]);

  const { month, year } = getCurrentMonthYear();

  // Monthly revenue data (last 6 months)
  const monthlyData = [];
  let m = month, y = year;
  for (let i = 0; i < 6; i++) {
    const mBills = bills.filter(b => b.month === m && b.year === y);
    const billed = mBills.reduce((s, b) => s + (b.totalAmount || 0), 0);
    const collected = mBills.reduce((s, b) => s + (b.paidAmount || 0), 0);
    monthlyData.unshift({ month: m, year: y, label: MONTH_SHORT[m - 1], billed, collected });
    const prev = getPreviousMonthYear(m, y);
    m = prev.month;
    y = prev.year;
  }

  // Revenue breakdown for current month
  const currentBills = bills.filter(b => b.month === month && b.year === year);
  const totalRent = currentBills.reduce((s, b) => s + (b.rent || 0), 0);
  const totalWater = currentBills.reduce((s, b) => s + (b.waterBill || 0), 0);
  const totalElectric = currentBills.reduce((s, b) => s + (b.electricBill || 0), 0);
  const totalWifi = currentBills.reduce((s, b) => s + (b.wifiBill || 0), 0);
  const totalBilled = currentBills.reduce((s, b) => s + (b.totalAmount || 0), 0);
  const totalCollected = currentBills.reduce((s, b) => s + (b.paidAmount || 0), 0);

  // All-time stats
  const allTimeBilled = bills.reduce((s, b) => s + (b.totalAmount || 0), 0);
  const allTimeCollected = bills.reduce((s, b) => s + (b.paidAmount || 0), 0);
  const collectionRate = allTimeBilled > 0 ? Math.round((allTimeCollected / allTimeBilled) * 100) : 0;

  // Outstanding balances per room
  const outstandingByRoom = {};
  bills.filter(b => b.status === 'unpaid' || b.status === 'partial').forEach(b => {
    const bal = (b.totalAmount || 0) - (b.paidAmount || 0);
    if (!outstandingByRoom[b.roomId]) {
      outstandingByRoom[b.roomId] = { roomId: b.roomId, tenantName: b.tenantName, total: 0, bills: [] };
    }
    outstandingByRoom[b.roomId].total += bal;
    outstandingByRoom[b.roomId].bills.push({ period: getMonthYearLabel(b.month, b.year), balance: bal });
  });

  const outstandingList = Object.values(outstandingByRoom).sort((a, b) => b.total - a.total);

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Reports</h1>
      <p class="page-subtitle">Financial summaries and analytics</p>
    </div>

    <div class="kpi-grid stagger-in">
      <div class="kpi-card kpi-revenue">
        <div class="kpi-icon">💰</div>
        <div class="kpi-label">All-Time Billed</div>
        <div class="kpi-value">${formatCurrency(allTimeBilled)}</div>
      </div>
      <div class="kpi-card kpi-occupancy">
        <div class="kpi-icon">📊</div>
        <div class="kpi-label">All-Time Collected</div>
        <div class="kpi-value">${formatCurrency(allTimeCollected)}</div>
      </div>
      <div class="kpi-card kpi-outstanding">
        <div class="kpi-icon">📋</div>
        <div class="kpi-label">Total Outstanding</div>
        <div class="kpi-value">${formatCurrency(allTimeBilled - allTimeCollected)}</div>
      </div>
      <div class="kpi-card kpi-overdue">
        <div class="kpi-icon">📈</div>
        <div class="kpi-label">Collection Rate</div>
        <div class="kpi-value">${collectionRate}%</div>
      </div>
    </div>

    <div class="grid-2 mt-24">
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Monthly Revenue (Last 6 Months)</h3>
        </div>
        <div class="report-chart-container">
          <canvas id="revenue-chart"></canvas>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Revenue Breakdown — ${getMonthYearLabel(month, year)}</h3>
        </div>
        <div class="bill-line-items" style="margin-top:8px;">
          <div class="bill-line-item">
            <span class="item-label">🏠 Rent Income</span>
            <span class="item-value">${formatCurrency(totalRent)}</span>
          </div>
          <div class="bill-line-item">
            <span class="item-label">💧 Water Bills</span>
            <span class="item-value">${formatCurrency(totalWater)}</span>
          </div>
          <div class="bill-line-item">
            <span class="item-label">⚡ Electric Bills</span>
            <span class="item-value">${formatCurrency(totalElectric)}</span>
          </div>
          <div class="bill-line-item">
            <span class="item-label">📶 WiFi Charges</span>
            <span class="item-value">${formatCurrency(totalWifi)}</span>
          </div>
        </div>
        <div class="bill-total mt-8">
          <span class="total-label">Total Billed</span>
          <span class="total-value">${formatCurrency(totalBilled)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:10px 14px;margin-top:8px;background:rgba(34,197,94,0.06);border-radius:var(--radius-sm);">
          <span style="color:var(--text-secondary);">Collected</span>
          <span style="font-weight:700;color:var(--accent-success);">${formatCurrency(totalCollected)}</span>
        </div>
      </div>
    </div>

    <!-- Monthly Itemized Category Revenue Breakdown Table -->
    <div class="card mt-24">
      <div class="card-header flex justify-between items-center">
        <h3 class="card-title">📊 Monthly Financial Analysis — Category Revenue Breakdown</h3>
        <span class="badge badge-info" style="font-size:12px;">Monthly Itemized Analysis</span>
      </div>
      <div class="table-wrapper">
        <table class="data-table">
          <thead>
            <tr>
              <th>Month / Year</th>
              <th>🏠 Rent Income</th>
              <th>💧 Water Money</th>
              <th>⚡ Electric Money</th>
              <th>📶 WiFi Income</th>
              <th>💰 Total Billed</th>
              <th>💵 Total Collected</th>
              <th>Collection %</th>
            </tr>
          </thead>
          <tbody>
            ${(() => {
              // Group all bills by month & year
              const monthMap = {};
              bills.forEach(b => {
                const key = `${b.year}-${String(b.month).padStart(2, '0')}`;
                if (!monthMap[key]) {
                  monthMap[key] = {
                    month: b.month,
                    year: b.year,
                    label: getMonthYearLabel(b.month, b.year),
                    rentBilled: 0, rentPaid: 0,
                    waterBilled: 0, waterPaid: 0,
                    electricBilled: 0, electricPaid: 0,
                    wifiBilled: 0, wifiPaid: 0,
                    totalBilled: 0, totalPaid: 0
                  };
                }
                const m = monthMap[key];
                m.rentBilled += b.rent || 0;
                m.rentPaid += b.rentPaid || 0;
                m.waterBilled += b.waterBill || 0;
                m.waterPaid += b.waterPaid || 0;
                m.electricBilled += b.electricBill || 0;
                m.electricPaid += b.electricPaid || 0;
                m.wifiBilled += b.wifiBill || 0;
                m.wifiPaid += b.wifiPaid || 0;
                m.totalBilled += b.totalAmount || 0;
                m.totalPaid += b.paidAmount || 0;
              });

              const sortedMonths = Object.values(monthMap).sort((a, b) => (b.year * 100 + b.month) - (a.year * 100 + a.month));

              if (sortedMonths.length === 0) {
                return `<tr><td colspan="8" style="text-align:center;color:var(--text-tertiary);">No billing history recorded yet.</td></tr>`;
              }

              return sortedMonths.map(m => {
                const rate = m.totalBilled > 0 ? Math.round((m.totalPaid / m.totalBilled) * 100) : 0;
                return `
                  <tr>
                    <td><strong>${m.label}</strong></td>
                    <td class="td-amount">
                      <div style="font-weight:600;color:var(--accent-primary);">${formatCurrency(m.rentPaid)}</div>
                      <div style="font-size:11px;color:var(--text-tertiary);">Billed: ${formatCurrency(m.rentBilled)}</div>
                    </td>
                    <td class="td-amount">
                      <div style="font-weight:600;color:#38bdf8;">${formatCurrency(m.waterPaid)}</div>
                      <div style="font-size:11px;color:var(--text-tertiary);">Billed: ${formatCurrency(m.waterBilled)}</div>
                    </td>
                    <td class="td-amount">
                      <div style="font-weight:600;color:#f59e0b;">${formatCurrency(m.electricPaid)}</div>
                      <div style="font-size:11px;color:var(--text-tertiary);">Billed: ${formatCurrency(m.electricBilled)}</div>
                    </td>
                    <td class="td-amount">
                      <div style="font-weight:600;color:#a855f7;">${formatCurrency(m.wifiPaid)}</div>
                      <div style="font-size:11px;color:var(--text-tertiary);">Billed: ${formatCurrency(m.wifiBilled)}</div>
                    </td>
                    <td class="td-amount"><strong>${formatCurrency(m.totalBilled)}</strong></td>
                    <td class="td-amount" style="color:var(--accent-success);font-weight:700;font-size:15px;">${formatCurrency(m.totalPaid)}</td>
                    <td>
                      <span class="badge ${rate >= 100 ? 'badge-success' : rate >= 50 ? 'badge-warning' : 'badge-danger'}">${rate}%</span>
                    </td>
                  </tr>
                `;
              }).join('');
            })()}
          </tbody>
        </table>
      </div>
    </div>

    <div class="card mt-24">
      <div class="card-header">
        <h3 class="card-title">Outstanding Balances by Room</h3>
      </div>
      ${outstandingList.length > 0 ? `
        <div class="table-wrapper">
          <table class="data-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Tenant</th>
                <th>Unpaid Periods</th>
                <th>Total Outstanding</th>
              </tr>
            </thead>
            <tbody>
              ${outstandingList.map(item => `
                <tr>
                  <td class="td-room">${item.roomId}</td>
                  <td>${item.tenantName || '—'}</td>
                  <td>${item.bills.map(b => `<span class="badge badge-danger" style="margin:2px;">${b.period}: ${formatCurrency(b.balance)}</span>`).join(' ')}</td>
                  <td class="td-amount" style="color:var(--accent-danger);font-size:16px;">${formatCurrency(item.total)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : `
        <div class="empty-state" style="padding:30px;">
          <div class="empty-icon">✅</div>
          <div class="empty-title">All Clear!</div>
          <div class="empty-text">No outstanding balances. All bills are fully paid.</div>
        </div>
      `}
    </div>
  `;

  // Draw chart
  drawRevenueChart(monthlyData);
}

function drawRevenueChart(data) {
  const canvas = document.getElementById('revenue-chart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * 2;
  canvas.height = rect.height * 2;
  ctx.scale(2, 2);

  const w = rect.width;
  const h = rect.height;
  const padding = { top: 20, right: 20, bottom: 40, left: 80 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;

  const maxVal = Math.max(...data.map(d => Math.max(d.billed, d.collected)), 1);
  const barGroupWidth = chartW / data.length;
  const barWidth = barGroupWidth * 0.3;
  const barGap = 4;

  // Background
  ctx.fillStyle = 'transparent';
  ctx.fillRect(0, 0, w, h);

  // Grid lines
  const gridLines = 5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  ctx.font = '11px Inter, sans-serif';
  ctx.fillStyle = '#5a6380';
  ctx.textAlign = 'right';

  for (let i = 0; i <= gridLines; i++) {
    const y = padding.top + (chartH / gridLines) * i;
    const val = maxVal - (maxVal / gridLines) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
    ctx.fillText(formatShortCurrency(val), padding.left - 8, y + 4);
  }

  // Bars
  data.forEach((d, i) => {
    const x = padding.left + barGroupWidth * i + barGroupWidth * 0.15;
    const billedH = (d.billed / maxVal) * chartH;
    const collectedH = (d.collected / maxVal) * chartH;

    // Billed bar
    const grad1 = ctx.createLinearGradient(x, padding.top + chartH - billedH, x, padding.top + chartH);
    grad1.addColorStop(0, 'rgba(99, 102, 241, 0.8)');
    grad1.addColorStop(1, 'rgba(99, 102, 241, 0.3)');
    ctx.fillStyle = grad1;
    roundRect(ctx, x, padding.top + chartH - billedH, barWidth, billedH, 4);

    // Collected bar
    const x2 = x + barWidth + barGap;
    const grad2 = ctx.createLinearGradient(x2, padding.top + chartH - collectedH, x2, padding.top + chartH);
    grad2.addColorStop(0, 'rgba(0, 212, 170, 0.8)');
    grad2.addColorStop(1, 'rgba(0, 212, 170, 0.3)');
    ctx.fillStyle = grad2;
    roundRect(ctx, x2, padding.top + chartH - collectedH, barWidth, collectedH, 4);

    // Label
    ctx.fillStyle = '#8892b0';
    ctx.textAlign = 'center';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText(d.label, x + barWidth + barGap / 2, h - padding.bottom + 20);
  });

  // Legend
  ctx.font = '11px Inter, sans-serif';
  const legendY = 12;

  ctx.fillStyle = 'rgba(99, 102, 241, 0.8)';
  ctx.fillRect(w - 180, legendY, 10, 10);
  ctx.fillStyle = '#8892b0';
  ctx.textAlign = 'left';
  ctx.fillText('Billed', w - 165, legendY + 9);

  ctx.fillStyle = 'rgba(0, 212, 170, 0.8)';
  ctx.fillRect(w - 100, legendY, 10, 10);
  ctx.fillStyle = '#8892b0';
  ctx.fillText('Collected', w - 85, legendY + 9);
}

function roundRect(ctx, x, y, w, h, r) {
  if (h <= 0) return;
  r = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
  ctx.fill();
}

function formatShortCurrency(val) {
  if (val >= 1000000) return '₱' + (val / 1000000).toFixed(1) + 'M';
  if (val >= 1000) return '₱' + (val / 1000).toFixed(0) + 'K';
  return '₱' + val.toFixed(0);
}
