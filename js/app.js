// ============================================================
// app.js — App Initialization & Setup
// ============================================================

import { DB } from './db.js';
import { router } from './router.js';
import { renderSidebar } from './components/sidebar.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderRooms } from './pages/rooms.js';
import { renderMeters } from './pages/meters.js';
import { renderBilling } from './pages/billing.js';
import { renderPayments } from './pages/payments.js';
import { renderReports } from './pages/reports.js';
import { renderSettings } from './pages/settings.js';
import { renderLogin } from './pages/login.js';
import { renderTenantPortal } from './pages/tenantPortal.js';
import { isAuthenticated, getCurrentUser } from './auth.js';

async function initApp() {
  // Seed default rooms & users
  await DB.seedRooms();
  await DB.seedUsers();
  await DB.getSettings(); // Ensure default settings exist

  const app = document.getElementById('app');

  // Render sidebar & toggle mobile menu button visibility
  const updateSidebar = async () => {
    const oldSidebar = document.getElementById('sidebar');
    if (oldSidebar) oldSidebar.remove();

    const mobileToggle = document.getElementById('mobile-toggle');

    if (window.location.hash === '#/login' || window.location.hash === '') {
      if (mobileToggle) mobileToggle.style.setProperty('display', 'none', 'important');
    } else {
      if (mobileToggle) mobileToggle.style.removeProperty('display');
      const sidebar = await renderSidebar();
      app.prepend(sidebar);
    }
  };

  await updateSidebar();
  window.addEventListener('hashchange', updateSidebar);

  // Mobile toggle
  const mobileToggle = document.getElementById('mobile-toggle');
  const overlay = document.getElementById('sidebar-overlay');
  if (mobileToggle) {
    mobileToggle.addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      if (sidebar) sidebar.classList.toggle('open');
      overlay.classList.toggle('show');
    });
  }
  if (overlay) {
    overlay.addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      if (sidebar) sidebar.classList.remove('open');
      overlay.classList.remove('show');
    });
  }

  // Setup router
  const mainContent = document.getElementById('main-content');
  router.setContainer(mainContent);

  router.on('login', renderLogin);
  router.on('my-bills', renderTenantPortal);
  router.on('dashboard', renderDashboard);
  router.on('rooms', renderRooms);
  router.on('meters', renderMeters);
  router.on('billing', renderBilling);
  router.on('payments', renderPayments);
  router.on('reports', renderReports);
  router.on('settings', renderSettings);

  // Enforce auth redirect
  const checkAuth = () => {
    const hash = window.location.hash;
    if (!isAuthenticated() && hash !== '#/login') {
      window.location.hash = '#/login';
    } else if (isAuthenticated() && hash === '#/login') {
      const u = getCurrentUser();
      window.location.hash = u.role === 'tenant' ? '#/my-bills' : '#/dashboard';
    }
  };

  window.addEventListener('hashchange', checkAuth);
  checkAuth();

  // Start routing
  router.start();
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);
