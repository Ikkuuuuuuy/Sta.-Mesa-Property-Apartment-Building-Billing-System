// ============================================================
// db.js — IndexedDB Wrapper for Property Management System
// ============================================================

const DB_NAME = 'PropertyManagerDB';
const DB_VERSION = 2;

const STORES = {
  ROOMS: 'rooms',
  TENANTS: 'tenants',
  METER_READINGS: 'meterReadings',
  BILLS: 'bills',
  PAYMENTS: 'payments',
  SETTINGS: 'settings',
  USERS: 'users',
  KYC: 'kyc',
  PAYMENT_PROOFS: 'paymentProofs',
  MAINTENANCE: 'maintenance',
};

let dbInstance = null;

/**
 * Open / initialize the database with all object stores.
 */
function openDB() {
  return new Promise((resolve, reject) => {
    if (dbInstance) return resolve(dbInstance);

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Rooms store
      if (!db.objectStoreNames.contains(STORES.ROOMS)) {
        const roomStore = db.createObjectStore(STORES.ROOMS, { keyPath: 'id' });
        roomStore.createIndex('floor', 'floor', { unique: false });
        roomStore.createIndex('type', 'type', { unique: false });
        roomStore.createIndex('status', 'status', { unique: false });
      }

      // Tenants store
      if (!db.objectStoreNames.contains(STORES.TENANTS)) {
        const tenantStore = db.createObjectStore(STORES.TENANTS, { keyPath: 'id', autoIncrement: true });
        tenantStore.createIndex('roomId', 'roomId', { unique: false });
        tenantStore.createIndex('active', 'active', { unique: false });
      }

      // Meter Readings store
      if (!db.objectStoreNames.contains(STORES.METER_READINGS)) {
        const meterStore = db.createObjectStore(STORES.METER_READINGS, { keyPath: 'id', autoIncrement: true });
        meterStore.createIndex('roomId', 'roomId', { unique: false });
        meterStore.createIndex('monthYear', ['month', 'year'], { unique: false });
        meterStore.createIndex('roomMonthYear', ['roomId', 'month', 'year'], { unique: false });
      }

      // Bills store
      if (!db.objectStoreNames.contains(STORES.BILLS)) {
        const billStore = db.createObjectStore(STORES.BILLS, { keyPath: 'id', autoIncrement: true });
        billStore.createIndex('roomId', 'roomId', { unique: false });
        billStore.createIndex('tenantId', 'tenantId', { unique: false });
        billStore.createIndex('monthYear', ['month', 'year'], { unique: false });
        billStore.createIndex('status', 'status', { unique: false });
      }

      // Payments store
      if (!db.objectStoreNames.contains(STORES.PAYMENTS)) {
        const payStore = db.createObjectStore(STORES.PAYMENTS, { keyPath: 'id', autoIncrement: true });
        payStore.createIndex('billId', 'billId', { unique: false });
        payStore.createIndex('roomId', 'roomId', { unique: false });
        payStore.createIndex('tenantId', 'tenantId', { unique: false });
        payStore.createIndex('date', 'date', { unique: false });
      }

      // Users store
      if (!db.objectStoreNames.contains(STORES.USERS)) {
        const userStore = db.createObjectStore(STORES.USERS, { keyPath: 'id', autoIncrement: true });
        userStore.createIndex('username', 'username', { unique: true });
        userStore.createIndex('role', 'role', { unique: false });
        userStore.createIndex('roomId', 'roomId', { unique: false });
      }

      // KYC Documents store
      if (!db.objectStoreNames.contains(STORES.KYC)) {
        const kycStore = db.createObjectStore(STORES.KYC, { keyPath: 'roomId' });
        kycStore.createIndex('status', 'status', { unique: false });
      }

      // Payment Proofs Upload queue
      if (!db.objectStoreNames.contains(STORES.PAYMENT_PROOFS)) {
        const proofStore = db.createObjectStore(STORES.PAYMENT_PROOFS, { keyPath: 'id', autoIncrement: true });
        proofStore.createIndex('roomId', 'roomId', { unique: false });
        proofStore.createIndex('status', 'status', { unique: false });
      }

      // Maintenance Requests store
      if (!db.objectStoreNames.contains(STORES.MAINTENANCE)) {
        const maintStore = db.createObjectStore(STORES.MAINTENANCE, { keyPath: 'id', autoIncrement: true });
        maintStore.createIndex('roomId', 'roomId', { unique: false });
        maintStore.createIndex('status', 'status', { unique: false });
      }

      // Settings store (single record)
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      reject(event.target.error);
    };
  });
}

// ── Generic CRUD helpers ─────────────────────────────────────

async function dbPut(storeName, data) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.put(data);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function dbGet(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function dbGetAll(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function dbDelete(storeName, key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.delete(key);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function dbGetByIndex(storeName, indexName, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const index = store.index(indexName);
    const request = index.getAll(value);
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function dbClear(storeName) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.clear();
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

// ── Domain-specific helpers ──────────────────────────────────

const DB = {
  // Rooms
  async getRooms() { return dbGetAll(STORES.ROOMS); },
  async getRoom(id) { return dbGet(STORES.ROOMS, id); },
  async saveRoom(room) { return dbPut(STORES.ROOMS, room); },
  async deleteRoom(id) { return dbDelete(STORES.ROOMS, id); },
  async getRoomsByFloor(floor) { return dbGetByIndex(STORES.ROOMS, 'floor', floor); },

  // Tenants
  async getTenants() { return dbGetAll(STORES.TENANTS); },
  async getTenant(id) { return dbGet(STORES.TENANTS, id); },
  async saveTenant(tenant) { return dbPut(STORES.TENANTS, tenant); },
  async deleteTenant(id) { return dbDelete(STORES.TENANTS, id); },
  async getTenantByRoom(roomId) {
    const tenants = await dbGetByIndex(STORES.TENANTS, 'roomId', roomId);
    return tenants.find(t => t.active) || null;
  },
  async getActiveTenants() {
    const all = await dbGetAll(STORES.TENANTS);
    return all.filter(t => t.active);
  },

  // Meter Readings
  async getMeterReadings() { return dbGetAll(STORES.METER_READINGS); },
  async getMeterReading(id) { return dbGet(STORES.METER_READINGS, id); },
  async saveMeterReading(reading) { return dbPut(STORES.METER_READINGS, reading); },
  async deleteMeterReading(id) { return dbDelete(STORES.METER_READINGS, id); },
  async getMeterReadingsByRoom(roomId) { return dbGetByIndex(STORES.METER_READINGS, 'roomId', roomId); },
  async getMeterReadingsByMonthYear(month, year) { return dbGetByIndex(STORES.METER_READINGS, 'monthYear', [month, year]); },
  async getMeterReadingForRoom(roomId, month, year) {
    const readings = await dbGetByIndex(STORES.METER_READINGS, 'roomMonthYear', [roomId, month, year]);
    return readings[0] || null;
  },

  // Bills
  async getBills() { return dbGetAll(STORES.BILLS); },
  async getBill(id) { return dbGet(STORES.BILLS, id); },
  async saveBill(bill) { return dbPut(STORES.BILLS, bill); },
  async deleteBill(id) { return dbDelete(STORES.BILLS, id); },
  async getBillsByRoom(roomId) { return dbGetByIndex(STORES.BILLS, 'roomId', roomId); },
  async getBillsByMonthYear(month, year) { return dbGetByIndex(STORES.BILLS, 'monthYear', [month, year]); },
  async getBillsByStatus(status) { return dbGetByIndex(STORES.BILLS, 'status', status); },

  // Payments
  async getPayments() { return dbGetAll(STORES.PAYMENTS); },
  async getPayment(id) { return dbGet(STORES.PAYMENTS, id); },
  async savePayment(payment) { return dbPut(STORES.PAYMENTS, payment); },
  async deletePayment(id) { return dbDelete(STORES.PAYMENTS, id); },
  async getPaymentsByBill(billId) { return dbGetByIndex(STORES.PAYMENTS, 'billId', billId); },
  async getPaymentsByRoom(roomId) { return dbGetByIndex(STORES.PAYMENTS, 'roomId', roomId); },

  // Settings
  async getSettings() {
    let settings = await dbGet(STORES.SETTINGS, 'main');
    if (!settings) {
      settings = {
        id: 'main',
        buildingName: 'Sta.Mesa Property',
        waterRate: 40,       // ₱ per cubic meter
        electricRate: 13,    // ₱ per kWh
        wifiRate: 650,       // ₱ per room
        lateFeePercent: 0,   // % late fee
        currency: '₱',
      };
      await dbPut(STORES.SETTINGS, settings);
    }
    return settings;
  },
  async saveSettings(settings) {
    settings.id = 'main';
    return dbPut(STORES.SETTINGS, settings);
  },

  // Users
  async getUsers() { return dbGetAll(STORES.USERS); },
  async getUser(id) { return dbGet(STORES.USERS, id); },
  async saveUser(user) { return dbPut(STORES.USERS, user); },
  async deleteUser(id) { return dbDelete(STORES.USERS, id); },

  // KYC Documents
  async getKYC(roomId) { return dbGet(STORES.KYC, roomId); },
  async getAllKYC() { return dbGetAll(STORES.KYC); },
  async saveKYC(kyc) { return dbPut(STORES.KYC, kyc); },

  // Payment Proof Uploads
  async getPaymentProofs() { return dbGetAll(STORES.PAYMENT_PROOFS); },
  async savePaymentProof(proof) { return dbPut(STORES.PAYMENT_PROOFS, proof); },
  async deletePaymentProof(id) { return dbDelete(STORES.PAYMENT_PROOFS, id); },
  async getPaymentProof(id) { return dbGet(STORES.PAYMENT_PROOFS, id); },

  // Maintenance Requests
  async getMaintenanceRequests() { return dbGetAll(STORES.MAINTENANCE); },
  async saveMaintenanceRequest(req) { return dbPut(STORES.MAINTENANCE, req); },
  async deleteMaintenanceRequest(id) { return dbDelete(STORES.MAINTENANCE, id); },
  async getMaintenanceRequest(id) { return dbGet(STORES.MAINTENANCE, id); },

  // Seed default rooms
  async seedRooms() {
    const existing = await this.getRooms();
    if (existing.length > 0) return;

    const rooms = [
      // 1st Floor — Commercial (101-103)
      { id: '101', floor: 1, number: '101', type: 'commercial', status: 'vacant', monthlyRent: 15000 },
      { id: '102', floor: 1, number: '102', type: 'commercial', status: 'vacant', monthlyRent: 15000 },
      { id: '103', floor: 1, number: '103', type: 'commercial', status: 'vacant', monthlyRent: 15000 },
      // 1st Floor — Residential (104-105)
      { id: '104', floor: 1, number: '104', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '105', floor: 1, number: '105', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      // 2nd Floor — Residential (201-205)
      { id: '201', floor: 2, number: '201', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '202', floor: 2, number: '202', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '203', floor: 2, number: '203', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '204', floor: 2, number: '204', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '205', floor: 2, number: '205', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      // 3rd Floor — Residential (301-305)
      { id: '301', floor: 3, number: '301', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '302', floor: 3, number: '302', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '303', floor: 3, number: '303', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '304', floor: 3, number: '304', type: 'residential', status: 'vacant', monthlyRent: 5000 },
      { id: '305', floor: 3, number: '305', type: 'residential', status: 'vacant', monthlyRent: 5000 },
    ];

    for (const room of rooms) {
      await this.saveRoom(room);
    }
  },

  // Seed default user accounts
  async seedUsers() {
    const existing = await this.getUsers();
    if (existing.length > 0) return;

    const defaultUsers = [
      { id: 1, username: 'owner', password: 'admin', role: 'owner', name: 'Building Owner' },
      { id: 2, username: 'manager', password: 'manager', role: 'management', name: 'Property Manager' },
    ];

    // Seed tenant accounts for 101 to 305
    const roomIds = ['101', '102', '103', '104', '105', '201', '202', '203', '204', '205', '301', '302', '303', '304', '305'];
    roomIds.forEach((roomId, idx) => {
      defaultUsers.push({
        id: idx + 10,
        username: `tenant${roomId}`,
        password: `pass${roomId}`,
        role: 'tenant',
        roomId: roomId,
        name: `Tenant Room ${roomId}`
      });
    });

    for (const u of defaultUsers) {
      await this.saveUser(u);
    }
  },

  // Export all data as JSON
  async exportAll() {
    return {
      rooms: await this.getRooms(),
      tenants: await this.getTenants(),
      meterReadings: await this.getMeterReadings(),
      bills: await this.getBills(),
      payments: await this.getPayments(),
      settings: await this.getSettings(),
      users: await this.getUsers(),
      kyc: await this.getAllKYC(),
      paymentProofs: await this.getPaymentProofs(),
      maintenance: await this.getMaintenanceRequests(),
      exportDate: new Date().toISOString(),
    };
  },

  // Import data from JSON
  async importAll(data) {
    if (data.rooms) { await dbClear(STORES.ROOMS); for (const r of data.rooms) await this.saveRoom(r); }
    if (data.tenants) { await dbClear(STORES.TENANTS); for (const t of data.tenants) await this.saveTenant(t); }
    if (data.meterReadings) { await dbClear(STORES.METER_READINGS); for (const m of data.meterReadings) await this.saveMeterReading(m); }
    if (data.bills) { await dbClear(STORES.BILLS); for (const b of data.bills) await this.saveBill(b); }
    if (data.payments) { await dbClear(STORES.PAYMENTS); for (const p of data.payments) await this.savePayment(p); }
    if (data.settings) await this.saveSettings(data.settings);
    if (data.users) { await dbClear(STORES.USERS); for (const u of data.users) await this.saveUser(u); }
    if (data.kyc) { await dbClear(STORES.KYC); for (const k of data.kyc) await this.saveKYC(k); }
    if (data.paymentProofs) { await dbClear(STORES.PAYMENT_PROOFS); for (const p of data.paymentProofs) await this.savePaymentProof(p); }
    if (data.maintenance) { await dbClear(STORES.MAINTENANCE); for (const m of data.maintenance) await this.saveMaintenanceRequest(m); }
  },
};

export { DB, STORES, openDB };
