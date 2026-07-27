// ============================================================
// login.js — Login Page for Owner, Management, and Tenants
// ============================================================

import { login } from '../auth.js';
import { toast } from '../components/toast.js';

export async function renderLogin(container) {
  container.innerHTML = `
    <div style="min-height: 85vh; display: flex; align-items: center; justify-content: center; padding: 20px;">
      <div class="card stagger-in" style="width: 100%; max-width: 440px; padding: 32px; background: rgba(12, 18, 41, 0.85); border: 1px solid var(--border-color);">
        <div style="text-align: center; margin-bottom: 28px;">
          <div style="width: 56px; height: 56px; border-radius: var(--radius-md); background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 28px; margin: 0 auto 12px; box-shadow: var(--shadow-glow);">
            🏢
          </div>
          <h2 style="font-size: 24px; font-weight: 800; color: var(--text-primary);">Sta.Mesa Property</h2>
          <p style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">Sign in to access your property billing portal</p>
        </div>

        <form id="login-form">
          <div class="form-group">
            <label class="form-label">Username / Room #</label>
            <input type="text" class="form-input" id="login-username" placeholder="e.g. owner, manager, or tenant101" required autofocus>
          </div>

          <div class="form-group">
            <label class="form-label">Password</label>
            <input type="password" class="form-input" id="login-password" placeholder="Enter password" required>
          </div>

          <button type="submit" class="btn btn-primary w-full mt-16" style="justify-content: center; padding: 12px;">
            🔑 Sign In
          </button>
        </form>

        <div style="margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--border-color); text-align: center;">
          <div style="font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-tertiary); margin-bottom: 12px;">
            ⚡ Quick Demo Logins
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
            <button class="btn btn-secondary btn-sm demo-login-btn" data-user="owner" data-pass="admin">👑 Owner</button>
            <button class="btn btn-secondary btn-sm demo-login-btn" data-user="manager" data-pass="manager">📋 Manager</button>
            <button class="btn btn-secondary btn-sm demo-login-btn" data-user="tenant101" data-pass="pass101">🏠 Tenant 101</button>
          </div>
        </div>
      </div>
    </div>
  `;

  // Handle Login submission
  const form = container.querySelector('#login-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = container.querySelector('#login-username').value;
    const p = container.querySelector('#login-password').value;

    try {
      const user = await login(u, p);
      toast.success(`Welcome back, ${user.name}!`);

      if (user.role === 'tenant') {
        window.location.hash = '#/my-bills';
      } else {
        window.location.hash = '#/dashboard';
      }
      setTimeout(() => window.location.reload(), 150);
    } catch (err) {
      toast.error(err.message || 'Login failed');
    }
  });

  // Demo logins
  container.querySelectorAll('.demo-login-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelector('#login-username').value = btn.dataset.user;
      container.querySelector('#login-password').value = btn.dataset.pass;
      form.dispatchEvent(new Event('submit'));
    });
  });
}
