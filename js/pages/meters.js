// ============================================================
// meters.js — Sub-Meter Readings Page
// ============================================================

import { DB } from '../db.js';
import { getCurrentMonthYear, getMonthYearLabel, getPreviousMonthYear, getNextMonthYear, formatCurrency, formatDate, escapeHTML, getFloorLabel } from '../utils.js';
import { toast } from '../components/toast.js';

let currentMonth, currentYear;

export async function renderMeters(container) {
  const { month, year } = getCurrentMonthYear();
  currentMonth = month;
  currentYear = year;

  await renderMetersPage(container);
}

async function renderMetersPage(container) {
  const rooms = await DB.getRooms();
  const occupiedRooms = rooms.filter(r => r.status === 'occupied').sort((a, b) => (parseInt(a.id) || 0) - (parseInt(b.id) || 0));
  const settings = await DB.getSettings();

  // Get current month readings
  const currentReadings = await DB.getMeterReadingsByMonthYear(currentMonth, currentYear);
  const readingMap = {};
  currentReadings.forEach(r => readingMap[r.roomId] = r);

  // Determine current month rates (from saved readings or global defaults)
  const savedWaterRate = currentReadings.find(r => r.waterRate != null)?.waterRate ?? settings.waterRate ?? 40;
  const savedElectricRate = currentReadings.find(r => r.electricRate != null)?.electricRate ?? settings.electricRate ?? 13;

  // Get previous month readings for reference
  const prev = getPreviousMonthYear(currentMonth, currentYear);
  const prevReadings = await DB.getMeterReadingsByMonthYear(prev.month, prev.year);
  const prevMap = {};
  prevReadings.forEach(r => prevMap[r.roomId] = r);

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Meter Readings & Monthly Rates</h1>
      <p class="page-subtitle">Set monthly utility rates and record water/electric sub-meter readings per room</p>
    </div>

    <div class="billing-month-nav">
      <button class="billing-nav-btn" id="btn-prev-month">◀</button>
      <div class="billing-month-label" id="meter-month-label">${getMonthYearLabel(currentMonth, currentYear)}</div>
      <button class="billing-nav-btn" id="btn-next-month">▶</button>
    </div>

    ${occupiedRooms.length === 0 ? `
      <div class="card">
        <div class="empty-state">
          <div class="empty-icon">⚡</div>
          <div class="empty-title">No Occupied Rooms</div>
          <div class="empty-text">Add tenants to rooms before recording meter readings.</div>
          <a href="#/rooms" class="btn btn-primary mt-16">Go to Rooms</a>
        </div>
      </div>
    ` : `
      <div class="card mb-24">
        <div class="card-header">
          <h3 class="card-title">⚙️ Rates for ${getMonthYearLabel(currentMonth, currentYear)}</h3>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">💧 Water Rate (₱ per cu.m.) for ${getMonthYearLabel(currentMonth, currentYear)}</label>
            <input type="number" class="form-input" id="input-month-water-rate" value="${savedWaterRate}" min="0" step="0.01">
            <div class="form-help">Utility company water rate for this specific month</div>
          </div>
          <div class="form-group">
            <label class="form-label">⚡ Electric Rate (₱ per kWh) for ${getMonthYearLabel(currentMonth, currentYear)}</label>
            <input type="number" class="form-input" id="input-month-electric-rate" value="${savedElectricRate}" min="0" step="0.01">
            <div class="form-help">Utility company electric rate for this specific month</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Enter Meter Readings (${getMonthYearLabel(currentMonth, currentYear)})</h3>
          <button class="btn btn-primary" id="btn-save-readings">💾 Save All Readings & Rates</button>
        </div>
        <div class="form-help mb-16">
          Enter current sub-meter readings. Consumption and bills recalculate automatically based on the selected month's rates.
        </div>

        <div class="table-wrapper">
          <table class="data-table" id="meter-table">
            <thead>
              <tr>
                <th>Room</th>
                <th>Water Prev</th>
                <th>Water Current</th>
                <th>Water Usage</th>
                <th>Water Bill</th>
                <th>Electric Prev</th>
                <th>Electric Current</th>
                <th>Electric Usage</th>
                <th>Electric Bill</th>
              </tr>
            </thead>
            <tbody>
              ${occupiedRooms.map(room => {
                const reading = readingMap[room.id];
                const prevReading = prevMap[room.id];
                const waterPrev = reading ? reading.waterPrev : (prevReading ? prevReading.waterCurr : 0);
                const waterCurr = reading ? (reading.waterCurr !== undefined ? reading.waterCurr : '') : '';
                const electricPrev = reading ? reading.electricPrev : (prevReading ? prevReading.electricCurr : 0);
                const electricCurr = reading ? (reading.electricCurr !== undefined ? reading.electricCurr : '') : '';

                const waterUsage = waterCurr !== '' ? Math.max(0, waterCurr - waterPrev) : 0;
                const electricUsage = electricCurr !== '' ? Math.max(0, electricCurr - electricPrev) : 0;
                const waterBill = waterUsage * savedWaterRate;
                const electricBill = electricUsage * savedElectricRate;

                return `
                  <tr data-room-id="${room.id}">
                    <td class="td-room">${room.id}</td>
                    <td>
                      <input type="number" class="form-input meter-input" data-field="waterPrev" value="${waterPrev}" min="0" style="width:100px;">
                    </td>
                    <td>
                      <input type="number" class="form-input meter-input" data-field="waterCurr" value="${waterCurr}" min="0" placeholder="Enter" style="width:100px;">
                    </td>
                    <td class="water-usage">${waterUsage.toFixed(2)} cu.m.</td>
                    <td class="water-bill td-amount">${formatCurrency(waterBill)}</td>
                    <td>
                      <input type="number" class="form-input meter-input" data-field="electricPrev" value="${electricPrev}" min="0" style="width:100px;">
                    </td>
                    <td>
                      <input type="number" class="form-input meter-input" data-field="electricCurr" value="${electricCurr}" min="0" placeholder="Enter" style="width:100px;">
                    </td>
                    <td class="electric-usage">${electricUsage.toFixed(2)} kWh</td>
                    <td class="electric-bill td-amount">${formatCurrency(electricBill)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card mt-24">
        <div class="card-header">
          <h3 class="card-title">Reading History</h3>
        </div>
        ${currentReadings.length > 0 ? `
          <div class="table-wrapper">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Water (prev → curr)</th>
                  <th>Water Usage</th>
                  <th>Electric (prev → curr)</th>
                  <th>Electric Usage</th>
                  <th>Recorded</th>
                </tr>
              </thead>
              <tbody>
                ${currentReadings.map(r => {
                  const wUsage = Math.max(0, (r.waterCurr || 0) - (r.waterPrev || 0));
                  const eUsage = Math.max(0, (r.electricCurr || 0) - (r.electricPrev || 0));
                  return `
                    <tr>
                      <td class="td-room">${r.roomId}</td>
                      <td>${r.waterPrev} → ${r.waterCurr}</td>
                      <td>${wUsage.toFixed(2)} cu.m.</td>
                      <td>${r.electricPrev} → ${r.electricCurr}</td>
                      <td>${eUsage.toFixed(2)} kWh</td>
                      <td>${formatDate(r.dateRecorded, 'short')}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="empty-state" style="padding:20px;">
            <div class="empty-text">No readings saved for this month yet.</div>
          </div>
        `}
      </div>
    `}
  `;

  // Month navigation
  container.querySelector('#btn-prev-month')?.addEventListener('click', () => {
    const p = getPreviousMonthYear(currentMonth, currentYear);
    currentMonth = p.month;
    currentYear = p.year;
    renderMetersPage(container);
  });

  container.querySelector('#btn-next-month')?.addEventListener('click', () => {
    const n = getNextMonthYear(currentMonth, currentYear);
    currentMonth = n.month;
    currentYear = n.year;
    renderMetersPage(container);
  });

  // Auto-calculate on input change
  const rateInputs = container.querySelectorAll('#input-month-water-rate, #input-month-electric-rate');
  rateInputs.forEach(input => {
    input.addEventListener('input', () => {
      container.querySelectorAll('#meter-table tbody tr').forEach(row => updateRowCalcs(row));
    });
  });

  container.querySelectorAll('.meter-input').forEach(input => {
    input.addEventListener('input', () => {
      const row = input.closest('tr');
      updateRowCalcs(row);
    });
  });

  // Save all readings
  container.querySelector('#btn-save-readings')?.addEventListener('click', async () => {
    await saveAllReadings(container);
  });
}

function updateRowCalcs(row) {
  const waterRate = parseFloat(document.getElementById('input-month-water-rate')?.value) || 0;
  const electricRate = parseFloat(document.getElementById('input-month-electric-rate')?.value) || 0;

  const waterPrev = parseFloat(row.querySelector('[data-field="waterPrev"]').value) || 0;
  const waterCurr = parseFloat(row.querySelector('[data-field="waterCurr"]').value) || 0;
  const electricPrev = parseFloat(row.querySelector('[data-field="electricPrev"]').value) || 0;
  const electricCurr = parseFloat(row.querySelector('[data-field="electricCurr"]').value) || 0;

  const waterUsage = Math.max(0, waterCurr - waterPrev);
  const electricUsage = Math.max(0, electricCurr - electricPrev);
  const waterBill = waterUsage * waterRate;
  const electricBill = electricUsage * electricRate;

  row.querySelector('.water-usage').textContent = `${waterUsage.toFixed(2)} cu.m.`;
  row.querySelector('.water-bill').textContent = formatCurrency(waterBill);
  row.querySelector('.electric-usage').textContent = `${electricUsage.toFixed(2)} kWh`;
  row.querySelector('.electric-bill').textContent = formatCurrency(electricBill);
}

async function saveAllReadings(container) {
  const waterRate = parseFloat(document.getElementById('input-month-water-rate').value) || 0;
  const electricRate = parseFloat(document.getElementById('input-month-electric-rate').value) || 0;

  const rows = container.querySelectorAll('#meter-table tbody tr');
  let savedCount = 0;

  for (const row of rows) {
    const roomId = row.dataset.roomId;
    const waterPrev = parseFloat(row.querySelector('[data-field="waterPrev"]').value) || 0;
    const waterCurr = parseFloat(row.querySelector('[data-field="waterCurr"]').value);
    const electricPrev = parseFloat(row.querySelector('[data-field="electricPrev"]').value) || 0;
    const electricCurr = parseFloat(row.querySelector('[data-field="electricCurr"]').value);

    if (isNaN(waterCurr) && isNaN(electricCurr)) continue;

    // Check if reading exists for this room/month
    const existing = await DB.getMeterReadingForRoom(roomId, currentMonth, currentYear);

    const reading = {
      ...(existing || {}),
      roomId,
      month: currentMonth,
      year: currentYear,
      waterRate,
      electricRate,
      waterPrev,
      waterCurr: isNaN(waterCurr) ? 0 : waterCurr,
      electricPrev,
      electricCurr: isNaN(electricCurr) ? 0 : electricCurr,
      dateRecorded: new Date().toISOString(),
    };

    await DB.saveMeterReading(reading);
    savedCount++;

    // Auto-update monthly bill for this room & month!
    const room = await DB.getRoom(roomId);
    const tenant = await DB.getTenantByRoom(roomId);
    if (room && tenant) {
      const waterUsage = Math.max(0, reading.waterCurr - reading.waterPrev);
      const electricUsage = Math.max(0, reading.electricCurr - reading.electricPrev);
      const waterBill = waterUsage * waterRate;
      const electricBill = electricUsage * electricRate;
      const wifiBill = settings.wifiRate || 650;
      const totalAmount = room.monthlyRent + waterBill + electricBill + wifiBill;

      const existingBill = await DB.getBillsByRoom(roomId).then(bills =>
        bills.find(b => b.month === currentMonth && b.year === currentYear)
      );

      const updatedBill = {
        ...(existingBill || {}),
        roomId: room.id,
        tenantId: tenant.id,
        tenantName: tenant.name,
        month: currentMonth,
        year: currentYear,
        rent: room.monthlyRent,
        waterBill,
        waterUsage,
        waterRate,
        waterPrev: reading.waterPrev,
        waterCurr: reading.waterCurr,
        electricBill,
        electricUsage,
        electricRate,
        electricPrev: reading.electricPrev,
        electricCurr: reading.electricCurr,
        wifiBill,
        totalAmount,
        paidAmount: existingBill ? (existingBill.paidAmount || 0) : 0,
        status: existingBill ? (existingBill.paidAmount >= totalAmount ? 'paid' : (existingBill.paidAmount > 0 ? 'partial' : 'unpaid')) : 'unpaid',
        dateCreated: `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`,
        dueDate: `${currentYear}-${String(currentMonth).padStart(2, '0')}-03`,
        dateGenerated: new Date().toISOString(),
      };

      await DB.saveBill(updatedBill);
    }
  }

  if (savedCount > 0) {
    toast.success(`Saved readings & automatically updated monthly bills for ${savedCount} room(s)!`);
    await renderMetersPage(container);
  } else {
    toast.warning('No readings to save. Please enter at least one current reading.');
  }
}
