import seedData from '../data/seed.json';

const STORAGE_KEYS = {
  PRODUCTS: 'kova_db_products_v1',
  USERS: 'kova_db_users_v1',
  ORDERS: 'kova_db_orders_v1',
  SESSION: 'kova_auth_session_v1',
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function readJson(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/**
 * Seeds localStorage collections from seed.json on first load (or if missing/corrupt).
 */
export function ensureSeeded() {
  if (!Array.isArray(readJson(STORAGE_KEYS.PRODUCTS))) {
    writeJson(STORAGE_KEYS.PRODUCTS, clone(seedData.products));
  }
  if (!Array.isArray(readJson(STORAGE_KEYS.USERS))) {
    writeJson(STORAGE_KEYS.USERS, clone(seedData.users));
  }
  if (!Array.isArray(readJson(STORAGE_KEYS.ORDERS))) {
    writeJson(STORAGE_KEYS.ORDERS, clone(seedData.orders));
  }
}

export function getStoredProducts() {
  ensureSeeded();
  return readJson(STORAGE_KEYS.PRODUCTS) || [];
}

export function saveStoredProducts(products) {
  writeJson(STORAGE_KEYS.PRODUCTS, products);
}

export function getStoredUsers() {
  ensureSeeded();
  return readJson(STORAGE_KEYS.USERS) || [];
}

export function saveStoredUsers(users) {
  writeJson(STORAGE_KEYS.USERS, users);
}

export function getStoredOrders() {
  ensureSeeded();
  return readJson(STORAGE_KEYS.ORDERS) || [];
}

export function saveStoredOrders(orders) {
  writeJson(STORAGE_KEYS.ORDERS, orders);
}

export function getStoredSession() {
  return readJson(STORAGE_KEYS.SESSION);
}

export function saveStoredSession(session) {
  if (session) {
    writeJson(STORAGE_KEYS.SESSION, session);
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
}

/**
 * Resets products, users, and orders back to the clean initial seed.json snapshot.
 */
export function resetAllStoredData() {
  writeJson(STORAGE_KEYS.PRODUCTS, clone(seedData.products));
  writeJson(STORAGE_KEYS.USERS, clone(seedData.users));
  writeJson(STORAGE_KEYS.ORDERS, clone(seedData.orders));
}
