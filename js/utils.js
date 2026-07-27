// ============================================================
// utils.js — Utility functions, formatters, date helpers
// ============================================================

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const MONTH_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

/**
 * Format a number as Philippine Peso currency.
 */
function formatCurrency(amount, symbol = '₱') {
  if (amount == null || isNaN(amount)) return `${symbol}0.00`;
  return `${symbol}${Number(amount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Format a date string or Date object to readable format.
 */
function formatDate(date, format = 'long') {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d)) return '—';

  if (format === 'long') {
    return d.toLocaleDateString('en-PH', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  }
  if (format === 'short') {
    return d.toLocaleDateString('en-PH', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  }
  if (format === 'iso') {
    return d.toISOString().split('T')[0];
  }
  return d.toLocaleDateString('en-PH');
}

/**
 * Get the current month (1–12) and year.
 */
function getCurrentMonthYear() {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
}

/**
 * Get a month label like "July 2026".
 */
function getMonthYearLabel(month, year) {
  return `${MONTHS[month - 1]} ${year}`;
}

/**
 * Get previous month/year.
 */
function getPreviousMonthYear(month, year) {
  if (month === 1) return { month: 12, year: year - 1 };
  return { month: month - 1, year: year };
}

/**
 * Get next month/year.
 */
function getNextMonthYear(month, year) {
  if (month === 12) return { month: 1, year: year + 1 };
  return { month: month + 1, year: year };
}

/**
 * Generate a unique ID (timestamp + random).
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

/**
 * Get room type badge class.
 */
function getRoomTypeClass(type) {
  return type === 'commercial' ? 'badge-commercial' : 'badge-residential';
}

/**
 * Get room type label.
 */
function getRoomTypeLabel(type) {
  return type === 'commercial' ? 'Commercial' : 'Residential';
}

/**
 * Get status badge class.
 */
function getStatusClass(status) {
  const map = {
    'occupied': 'badge-success',
    'vacant': 'badge-danger',
    'paid': 'badge-success',
    'partial': 'badge-warning',
    'unpaid': 'badge-danger',
    'overdue': 'badge-danger',
  };
  return map[status] || 'badge-default';
}

/**
 * Get status label.
 */
function getStatusLabel(status) {
  const map = {
    'occupied': 'Occupied',
    'vacant': 'Vacant',
    'paid': 'Paid',
    'partial': 'Partial',
    'unpaid': 'Unpaid',
    'overdue': 'Overdue',
  };
  return map[status] || status;
}

/**
 * Get floor label.
 */
function getFloorLabel(floor) {
  const map = { 1: '1st Floor', 2: '2nd Floor', 3: '3rd Floor' };
  return map[floor] || `Floor ${floor}`;
}

/**
 * Debounce function.
 */
function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Escape HTML to prevent XSS.
 */
function escapeHTML(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Animate a number counting up.
 */
function animateValue(element, start, end, duration = 800) {
  const startTime = performance.now();
  const diff = end - start;

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
    const current = start + diff * eased;
    element.textContent = formatCurrency(current);
    if (progress < 1) requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

/**
 * Create an element from an HTML string.
 */
function createElement(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstChild;
}

/**
 * Download a JSON file.
 */
function downloadJSON(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export {
  MONTHS, MONTH_SHORT,
  formatCurrency, formatDate,
  getCurrentMonthYear, getMonthYearLabel,
  getPreviousMonthYear, getNextMonthYear,
  generateId,
  getRoomTypeClass, getRoomTypeLabel,
  getStatusClass, getStatusLabel,
  getFloorLabel,
  debounce, escapeHTML,
  animateValue, createElement, downloadJSON,
};
