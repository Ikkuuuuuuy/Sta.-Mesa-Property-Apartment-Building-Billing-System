// ============================================================
// sidebar.js — Navigation Sidebar Component
// ============================================================

import { router } from '../router.js';
import { DB } from '../db.js';
import { getCurrentUser, logout } from '../auth.js';

export async function renderSidebar() {
  const user = getCurrentUser();
  const role = user?.role || 'owner';
  const overdueBills = await getOverdueCount();

  const sidebar = document.createElement('aside');
  sidebar.className = 'sidebar';
  sidebar.id = 'sidebar';

  let navSections = [];

  if (role === 'tenant') {
    navSections = [
      {
        section: 'Tenant Portal',
        items: [
          { route: 'my-bills', icon: '🧾', label: 'My Bills & Portal' },
        ]
      }
    ];
  } else {
    navSections = [
      {
        section: 'Overview',
        items: [
          { route: 'dashboard', icon: '📊', label: 'Dashboard' },
        ]
      },
      {
        section: 'Management',
        items: [
          { route: 'rooms', icon: '🏠', label: 'Rooms & Tenants' },
          { route: 'meters', icon: '⚡', label: 'Meter Readings' },
        ]
      },
      {
        section: 'Finance',
        items: [
          { route: 'billing', icon: '🧾', label: 'Billing' },
          { route: 'payments', icon: '💰', label: 'Payments' },
          { route: 'reports', icon: '📈', label: 'Reports' },
        ]
      },
      {
        section: 'System',
        items: [
          ...(role === 'owner' ? [{ route: 'settings', icon: '⚙️', label: 'Settings' }] : []),
        ]
      }
    ];
  }

  const roleTitle = role === 'owner' ? '👑 Owner' : role === 'management' ? '📋 Management' : `🏠 Tenant (Room ${user?.roomId || ''})`;

  sidebar.innerHTML = `
    <div class="sidebar-header">
      <a class="sidebar-brand" href="#/${role === 'tenant' ? 'my-bills' : 'dashboard'}">
        <div class="brand-icon">🏢</div>
        <div class="brand-text">
          <span class="brand-name">Sta.Mesa Property</span>
          <span class="brand-sub">Billing System</span>
        </div>
      </a>
    </div>
    <nav class="sidebar-nav">
      ${navSections.map(section => `
        <div class="nav-section">
          <div class="nav-section-title">${section.section}</div>
          ${section.items.map(item => `
            <a class="nav-link ${router.getPath() === item.route ? 'active' : ''}"
               data-route="${item.route}"
               href="#/${item.route}">
              <span class="nav-icon">${item.icon}</span>
              <span>${item.label}</span>
              ${item.route === 'billing' && overdueBills > 0 ? `<span class="nav-badge">${overdueBills}</span>` : ''}
            </a>
          `).join('')}
        </div>
      `).join('')}
    </nav>
    <div class="sidebar-footer">
      ${user ? `
        <div style="padding: 10px; background: rgba(255, 255, 255, 0.03); border-radius: var(--radius-sm); margin-bottom: 8px;">
          <div style="font-size: 13px; font-weight: 600; color: var(--text-primary); text-overflow: ellipsis; overflow: hidden;">${user.name}</div>
          <div style="font-size: 11px; color: var(--accent-primary); font-weight: 500;">${roleTitle}</div>
        </div>
        <button class="btn btn-secondary btn-sm w-full" id="btn-sidebar-logout" style="justify-content: center;">
          🚪 Log Out
        </button>
      ` : `
        <a href="#/login" class="btn btn-primary btn-sm w-full" style="justify-content: center;">
          🔑 Log In
        </a>
      `}
      <div style="padding: 8px 4px 0; font-size: 10px; color: var(--text-tertiary); text-align: center;">
        Sta.Mesa Property v1.0
      </div>
    </div>
  `;

  // Attach Logout Handler
  sidebar.querySelector('#btn-sidebar-logout')?.addEventListener('click', () => {
    logout();
  });

  return sidebar;
}

async function getOverdueCount() {
  try {
    const bills = await DB.getBills();
    return bills.filter(b => b.status === 'unpaid' || b.status === 'partial').length;
  } catch {
    return 0;
  }
}

export async function updateSidebarBadge() {
  const count = await getOverdueCount();
  const badge = document.querySelector('.nav-link[data-route="billing"] .nav-badge');
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? '' : 'none';
  }
}
