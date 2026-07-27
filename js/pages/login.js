// ============================================================
// login.js — Login Page for Owner, Management, and Tenants
// ============================================================

import { login } from '../auth.js';
import { toast } from '../components/toast.js';

export async function renderLogin(container) {
  container.innerHTML = `
    <div style="min-height: calc(100vh - 40px); display: flex; align-items: center; justify-content: center; width: 100%; padding: 20px 0;">
      <div class="card stagger-in" style="width: 100%; max-width: 420px; padding: 36px; background: rgba(12, 18, 41, 0.95); border: 1px solid rgba(255, 255, 255, 0.1); box-shadow: 0 20px 40px rgba(0, 0, 0, 0.6); border-radius: var(--radius-lg);">
        <div style="text-align: center; margin-bottom: 28px;">
          <div style="width: 64px; height: 64px; border-radius: var(--radius-md); background: var(--gradient-primary); display: flex; align-items: center; justify-content: center; font-size: 32px; margin: 0 auto 16px; box-shadow: var(--shadow-glow);">
            🏢
          </div>
          <h2 style="font-size: 24px; font-weight: 800; color: var(--text-primary); letter-spacing: -0.02em;">Sta.Mesa Property</h2>
          <p style="font-size: 13px; color: var(--text-secondary); margin-top: 6px;">Sign in to your account</p>
        </div>

        <form id="login-form">
          <div class="form-group">
            <label class="form-label">Username / Account</label>
            <input type="text" class="form-input" id="login-username" placeholder="Enter username or room #" required autofocus style="padding: 12px 14px; font-size: 14px;">
          </div>

          <div class="form-group">
            <label class="form-label">Password</label>
            <div style="position: relative;">
              <input type="password" class="form-input" id="login-password" placeholder="Enter password" required style="padding: 12px 42px 12px 14px; font-size: 14px; width: 100%;">
              <button type="button" id="btn-toggle-pw" style="position: absolute; right: 12px; top: 50%; transform: translateY(-50%); background: none; border: none; color: var(--text-tertiary); cursor: pointer; font-size: 16px;" title="Toggle Password">👁️</button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary w-full mt-20" style="justify-content: center; padding: 13px; font-size: 15px; font-weight: 600;">
            🔑 Sign In
          </button>
        </form>
      </div>
    </div>
  `;

  // Password toggle
  const pwInput = container.querySelector('#login-password');
  const toggleBtn = container.querySelector('#btn-toggle-pw');
  toggleBtn.addEventListener('click', () => {
    const isPw = pwInput.type === 'password';
    pwInput.type = isPw ? 'text' : 'password';
    toggleBtn.textContent = isPw ? '🔒' : '👁️';
  });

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
      toast.error(err.message || 'Invalid credentials');
    }
  });
}
