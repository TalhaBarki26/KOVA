import { ApiError } from './errors';
import { generateRandomHex, hashPassword, verifyPassword } from './crypto';
import {
  getStoredOrders,
  getStoredProducts,
  getStoredSession,
  getStoredUsers,
  resetAllStoredData,
  saveStoredOrders,
  saveStoredProducts,
  saveStoredSession,
  saveStoredUsers,
} from './storage';
import {
  isValidEmail,
  validateOrderInput,
  validateProductInput,
  validateSignupInput,
} from './validators';

export { ApiError };

const FREE_SHIPPING_THRESHOLD = 10000; // PKR
const STANDARD_SHIPPING_FEE = 250; // PKR
const VALID_ORDER_STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'];

// Artificial network latency range (ms) so UI async states behave like a real REST API
function simulateDelay(minMs = 110, maxMs = 210) {
  const duration = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  return new Promise((resolve) => {
    setTimeout(resolve, duration);
  });
}

function computeTotalStock(stockBySize) {
  return Object.values(stockBySize || {}).reduce((sum, qty) => sum + Number(qty || 0), 0);
}

function enrichProduct(product) {
  return {
    ...product,
    totalStock: computeTotalStock(product.stockBySize),
  };
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function getAuthenticatedUserOrNull() {
  const session = getStoredSession();
  if (!session?.userId) return null;
  const users = getStoredUsers();
  return users.find((u) => u.id === session.userId) || null;
}

function requireAuthUser() {
  const user = getAuthenticatedUserOrNull();
  if (!user) {
    throw new ApiError(401, 'Authentication required. Please sign in.', 'UNAUTHORIZED');
  }
  return user;
}

function requireAdminUser() {
  const user = requireAuthUser();
  if (user.role !== 'admin') {
    throw new ApiError(403, 'Administrator access required.', 'FORBIDDEN');
  }
  return user;
}

function nextId(collection) {
  return collection.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

// ---------------------------------------------------------------------------
// Catalog Endpoints
// ---------------------------------------------------------------------------

export async function getProducts(filters = {}) {
  await simulateDelay();

  const {
    category = '',
    size = '',
    minPrice = '',
    maxPrice = '',
    sort = 'newest',
    search = '',
    newArrival = '',
    onSale = '',
  } = filters;

  let items = getStoredProducts().map(enrichProduct);

  if (category && ['t-shirts', 'trousers'].includes(category)) {
    items = items.filter((p) => p.category === category);
  }

  if (newArrival === true || newArrival === 'true' || newArrival === '1') {
    items = items.filter((p) => Boolean(p.isNewArrival));
  }

  if (onSale === true || onSale === 'true' || onSale === '1') {
    items = items.filter((p) => p.salePrice !== null && p.salePrice !== undefined);
  }

  if (minPrice !== '' && minPrice !== null && minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
    const min = Number(minPrice);
    items = items.filter((p) => (p.salePrice ?? p.price) >= min);
  }

  if (maxPrice !== '' && maxPrice !== null && maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
    const max = Number(maxPrice);
    items = items.filter((p) => (p.salePrice ?? p.price) <= max);
  }

  if (search && String(search).trim()) {
    const term = String(search).trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(term) ||
        p.description.toLowerCase().includes(term) ||
        (p.subcategory || '').toLowerCase().includes(term)
    );
  }

  if (size && String(size).trim()) {
    const targetSize = String(size).trim();
    items = items.filter(
      (p) => p.sizes.includes(targetSize) && Number(p.stockBySize?.[targetSize] ?? 0) > 0
    );
  }

  items.sort((a, b) => {
    const priceA = a.salePrice ?? a.price;
    const priceB = b.salePrice ?? b.price;
    if (sort === 'price_asc') return priceA - priceB || b.id - a.id;
    if (sort === 'price_desc') return priceB - priceA || b.id - a.id;
    // Default 'newest': sort newest createdAt first, then ID desc
    const dateDiff = Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
    return dateDiff !== 0 ? dateDiff : b.id - a.id;
  });

  return { products: items, total: items.length };
}

export async function getProduct(slug) {
  await simulateDelay();
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const product = getStoredProducts().find((p) => p.slug === cleanSlug);
  if (!product) {
    throw new ApiError(404, 'Product not found.', 'NOT_FOUND');
  }
  return { product: enrichProduct(product) };
}

// ---------------------------------------------------------------------------
// Auth Endpoints
// ---------------------------------------------------------------------------

export async function login({ email, password }) {
  await simulateDelay();

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!isValidEmail(normalizedEmail) || !rawPassword) {
    throw new ApiError(400, 'Valid email and password are required.', 'VALIDATION_ERROR');
  }

  const users = getStoredUsers();
  const user = users.find((u) => u.email === normalizedEmail);
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const matches = await verifyPassword(rawPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
  }

  const token = `kova_demo_${generateRandomHex(8)}`;
  saveStoredSession({ token, userId: user.id });

  return { token, user: sanitizeUser(user) };
}

export async function signup({ name, email, password }) {
  await simulateDelay();

  const { errors, data } = validateSignupInput({ name, email, password });
  if (errors.length > 0) {
    throw new ApiError(400, errors[0], 'VALIDATION_ERROR', errors);
  }

  const users = getStoredUsers();
  if (users.some((u) => u.email === data.email)) {
    throw new ApiError(409, 'An account with this email already exists.', 'EMAIL_EXISTS');
  }

  const passwordHash = await hashPassword(data.password);
  const newUser = {
    id: nextId(users),
    name: data.name,
    email: data.email,
    passwordHash,
    role: 'customer',
    createdAt: new Date().toISOString(),
  };

  saveStoredUsers([...users, newUser]);

  const token = `kova_demo_${generateRandomHex(8)}`;
  saveStoredSession({ token, userId: newUser.id });

  return { token, user: sanitizeUser(newUser) };
}

export async function logout() {
  await simulateDelay(50, 90);
  saveStoredSession(null);
  return { ok: true };
}

export async function getCurrentUser() {
  await simulateDelay(40, 80);
  const user = getAuthenticatedUserOrNull();
  return { user: user ? sanitizeUser(user) : null };
}

// ---------------------------------------------------------------------------
// Order Endpoints
// ---------------------------------------------------------------------------

export async function placeOrder(orderInput) {
  await simulateDelay();

  const { errors, data } = validateOrderInput(orderInput);
  if (errors.length > 0) {
    throw new ApiError(400, errors[0], 'VALIDATION_ERROR', errors);
  }

  const products = getStoredProducts();
  const productMap = new Map(products.map((p) => [p.id, p]));

  // Track cumulative requested qty per product+size before applying any stock decrements
  const requestedByVariant = new Map();
  const preparedItems = [];
  let subtotal = 0;
  let itemIdCursor = 1;

  for (const reqItem of data.items) {
    const product = productMap.get(reqItem.productId);
    if (!product) {
      throw new ApiError(
        404,
        `One of the garments in your bag is no longer available.`,
        'PRODUCT_NOT_FOUND'
      );
    }

    if (!product.sizes.includes(reqItem.size)) {
      throw new ApiError(
        400,
        `Size "${reqItem.size}" is not available for ${product.name}.`,
        'INVALID_SIZE'
      );
    }

    const chosenColor = reqItem.color || product.colors[0] || 'Default';
    if (!product.colors.includes(chosenColor)) {
      throw new ApiError(
        400,
        `Color "${chosenColor}" is not available for ${product.name}.`,
        'INVALID_COLOR'
      );
    }

    const variantKey = `${product.id}::${reqItem.size}`;
    const alreadyRequested = requestedByVariant.get(variantKey) || 0;
    const totalRequested = alreadyRequested + reqItem.quantity;
    const available = Number(product.stockBySize?.[reqItem.size] ?? 0);

    if (available < totalRequested) {
      throw new ApiError(
        409,
        `Insufficient stock for ${product.name} (Size ${reqItem.size}). Only ${available} available.`,
        'INSUFFICIENT_STOCK'
      );
    }

    requestedByVariant.set(variantKey, totalRequested);
    const unitPrice = product.salePrice ?? product.price;
    subtotal += unitPrice * reqItem.quantity;

    preparedItems.push({
      id: itemIdCursor,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      size: reqItem.size,
      color: chosenColor,
      unitPrice,
      quantity: reqItem.quantity,
      image: product.images[0] || '',
    });
    itemIdCursor += 1;
  }

  // Commit stock decrements now that all line items are validated
  const now = new Date().toISOString();
  const updatedProducts = products.map((product) => {
    let changed = false;
    const nextStock = { ...product.stockBySize };
    for (const sz of product.sizes) {
      const requested = requestedByVariant.get(`${product.id}::${sz}`);
      if (requested) {
        nextStock[sz] = Math.max(0, Number(nextStock[sz] ?? 0) - requested);
        changed = true;
      }
    }
    if (!changed) return product;
    return {
      ...product,
      stockBySize: nextStock,
      totalStock: computeTotalStock(nextStock),
      updatedAt: now,
    };
  });
  saveStoredProducts(updatedProducts);

  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const total = subtotal + shippingFee;
  const orders = getStoredOrders();
  const currentUser = getAuthenticatedUserOrNull();

  let orderNumber = `KOVA-${generateRandomHex(3)}`;
  while (orders.some((o) => o.orderNumber === orderNumber)) {
    orderNumber = `KOVA-${generateRandomHex(3)}`;
  }

  const newOrder = {
    id: nextId(orders),
    orderNumber,
    userId: currentUser ? currentUser.id : null,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    customerPhone: data.customerPhone,
    shippingAddress: data.shippingAddress,
    city: data.city,
    postalCode: data.postalCode,
    notes: data.notes,
    paymentMethod: 'COD',
    status: 'pending',
    subtotal,
    shippingFee,
    total,
    createdAt: now,
    updatedAt: now,
    items: preparedItems,
  };

  saveStoredOrders([newOrder, ...orders]);
  return { order: newOrder };
}

export async function getOrders() {
  await simulateDelay();
  const user = requireAuthUser();
  const orders = getStoredOrders()
    .filter((o) => o.userId === user.id)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id);
  return { orders };
}

export async function getOrderByNumber(orderNumber) {
  await simulateDelay();
  const normalized = String(orderNumber || '').trim().toUpperCase();
  const order = getStoredOrders().find((o) => o.orderNumber === normalized);
  if (!order) {
    throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  }
  return { order };
}

// ---------------------------------------------------------------------------
// Admin Endpoints (role-protected)
// ---------------------------------------------------------------------------

export async function adminGetStats() {
  await simulateDelay(60, 120);
  requireAdminUser();

  const products = getStoredProducts().map(enrichProduct);
  const orders = getStoredOrders();

  const lowStockCount = products.filter((p) => p.totalStock <= 10).length;
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const revenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);

  return {
    stats: {
      totalProducts: products.length,
      lowStockCount,
      totalOrders: orders.length,
      pendingOrders,
      revenue,
    },
  };
}

export async function adminGetProducts() {
  await simulateDelay(80, 150);
  requireAdminUser();
  const products = getStoredProducts()
    .map(enrichProduct)
    .sort((a, b) => b.id - a.id);
  return { products };
}

export async function adminCreateProduct(productData) {
  await simulateDelay();
  requireAdminUser();

  const { errors, data } = validateProductInput(productData);
  if (errors.length > 0) {
    throw new ApiError(400, errors[0], 'VALIDATION_ERROR', errors);
  }

  const products = getStoredProducts();
  if (products.some((p) => p.slug === data.slug)) {
    throw new ApiError(409, 'A product with this slug already exists.', 'SLUG_CONFLICT');
  }

  const now = new Date().toISOString();
  const created = {
    id: nextId(products),
    ...data,
    totalStock: computeTotalStock(data.stockBySize),
    createdAt: now,
    updatedAt: now,
  };

  saveStoredProducts([...products, created]);
  return { product: enrichProduct(created) };
}

export async function adminUpdateProduct(id, productData) {
  await simulateDelay();
  requireAdminUser();

  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new ApiError(400, 'Invalid product ID.', 'INVALID_ID');
  }

  const products = getStoredProducts();
  const existingIndex = products.findIndex((p) => p.id === productId);
  if (existingIndex === -1) {
    throw new ApiError(404, 'Product not found.', 'NOT_FOUND');
  }

  const { errors, data } = validateProductInput(productData);
  if (errors.length > 0) {
    throw new ApiError(400, errors[0], 'VALIDATION_ERROR', errors);
  }

  if (products.some((p) => p.slug === data.slug && p.id !== productId)) {
    throw new ApiError(409, 'Another product already uses this slug.', 'SLUG_CONFLICT');
  }

  const existing = products[existingIndex];
  const updated = {
    ...existing,
    ...data,
    totalStock: computeTotalStock(data.stockBySize),
    updatedAt: new Date().toISOString(),
  };

  const nextProducts = [...products];
  nextProducts[existingIndex] = updated;
  saveStoredProducts(nextProducts);

  return { product: enrichProduct(updated) };
}

export async function adminDeleteProduct(id) {
  await simulateDelay();
  requireAdminUser();

  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new ApiError(400, 'Invalid product ID.', 'INVALID_ID');
  }

  const products = getStoredProducts();
  const filtered = products.filter((p) => p.id !== productId);
  if (filtered.length === products.length) {
    throw new ApiError(404, 'Product not found.', 'NOT_FOUND');
  }

  saveStoredProducts(filtered);
  return { deletedId: productId };
}

export async function adminGetOrders() {
  await simulateDelay(80, 150);
  requireAdminUser();
  const orders = getStoredOrders().sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id
  );
  return { orders };
}

export async function updateOrderStatus(orderId, status) {
  await simulateDelay();
  requireAdminUser();

  const id = Number(orderId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ApiError(400, 'Invalid order ID.', 'INVALID_ID');
  }
  if (!VALID_ORDER_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      `Status must be one of: ${VALID_ORDER_STATUSES.join(', ')}`,
      'INVALID_STATUS'
    );
  }

  const orders = getStoredOrders();
  const index = orders.findIndex((o) => o.id === id);
  if (index === -1) {
    throw new ApiError(404, 'Order not found.', 'NOT_FOUND');
  }

  const updated = {
    ...orders[index],
    status,
    updatedAt: new Date().toISOString(),
  };

  const nextOrders = [...orders];
  nextOrders[index] = updated;
  saveStoredOrders(nextOrders);

  return { order: updated };
}

export async function resetDemoData() {
  await simulateDelay(150, 250);
  const currentAdmin = requireAdminUser();
  resetAllStoredData();

  // Keep the signed-in admin active after restoring seeded users
  const seededAdmin = getStoredUsers().find((u) => u.email === currentAdmin.email)
    || getStoredUsers().find((u) => u.role === 'admin');
  if (seededAdmin) {
    const token = `kova_demo_${generateRandomHex(8)}`;
    saveStoredSession({ token, userId: seededAdmin.id });
  }

  return { ok: true };
}
