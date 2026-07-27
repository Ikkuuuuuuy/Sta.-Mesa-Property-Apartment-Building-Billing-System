// ============================================================
// auth.js — Authentication & Role-Based Access Control System
// ============================================================

import { DB } from './db.js';

const AUTH_KEY = 'sta_mesa_current_user';

export const ROLES = {
  OWNER: 'owner',
  MANAGEMENT: 'management',
  TENANT: 'tenant',
};

/**
 * Get current logged in user.
 */
export function getCurrentUser() {
  const json = localStorage.getItem(AUTH_KEY);
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/**
 * Save user session.
 */
export function setCurrentUser(user) {
  if (!user) {
    localStorage.removeItem(AUTH_KEY);
  } else {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
  }
}

/**
 * Check if user is logged in.
 */
export function isAuthenticated() {
  return getCurrentUser() !== null;
}

/**
 * Check user role.
 */
export function hasRole(role) {
  const user = getCurrentUser();
  if (!user) return false;
  if (user.role === ROLES.OWNER) return true; // Owner has all permissions
  return user.role === role;
}

/**
 * Login user.
 */
export async function login(username, password) {
  const users = await DB.getUsers();
  const user = users.find(u => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password);

  if (!user) {
    throw new Error('Invalid username or password');
  }

  setCurrentUser(user);
  return user;
}

/**
 * Logout user.
 */
export function logout() {
  localStorage.removeItem(AUTH_KEY);
  window.location.hash = '#/login';
  window.location.reload();
}
