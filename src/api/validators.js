const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;

export function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_RE.test(email.trim());
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function validateSignupInput(body) {
  const errors = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 80) {
    errors.push('Name must be between 2 and 80 characters.');
  }
  if (!isValidEmail(email)) {
    errors.push('A valid email address is required.');
  }
  if (password.length < 6 || password.length > 128) {
    errors.push('Password must be at least 6 characters.');
  }

  return { errors, data: { name, email, password } };
}

export function validateProductInput(body) {
  const errors = [];
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const slug = slugify(body?.slug || name);
  const description = typeof body?.description === 'string' ? body.description.trim() : '';
  const price = Number(body?.price);
  const hasSale =
    body?.salePrice !== undefined && body?.salePrice !== null && body?.salePrice !== '';
  const salePrice = hasSale ? Number(body.salePrice) : null;
  const category = body?.category;
  const subcategory = typeof body?.subcategory === 'string' ? body.subcategory.trim() : '';
  const isNewArrival = Boolean(body?.isNewArrival);

  if (name.length < 2 || name.length > 120) {
    errors.push('Product name must be between 2 and 120 characters.');
  }
  if (!slug) {
    errors.push('Product slug is required.');
  }
  if (description.length < 10) {
    errors.push('Description must be at least 10 characters.');
  }
  if (!Number.isInteger(price) || price <= 0) {
    errors.push('Price must be a positive integer (PKR).');
  }
  if (
    salePrice !== null &&
    (!Number.isInteger(salePrice) || salePrice <= 0 || salePrice >= price)
  ) {
    errors.push('Sale price must be a positive integer lower than regular price.');
  }
  if (!['t-shirts', 'trousers'].includes(category)) {
    errors.push('Category must be "t-shirts" or "trousers".');
  }

  const sizes = Array.isArray(body?.sizes)
    ? body.sizes.map((s) => String(s).trim()).filter(Boolean)
    : [];
  if (sizes.length === 0) {
    errors.push('At least one size is required.');
  }

  const colors = Array.isArray(body?.colors)
    ? body.colors.map((c) => String(c).trim()).filter(Boolean)
    : [];
  if (colors.length === 0) {
    errors.push('At least one color is required.');
  }

  const rawStock =
    body?.stockBySize && typeof body.stockBySize === 'object' ? body.stockBySize : {};
  const stockBySize = {};
  for (const size of sizes) {
    const qty = Number(rawStock[size] ?? 0);
    if (!Number.isInteger(qty) || qty < 0) {
      errors.push(`Stock for size ${size} must be a non-negative integer.`);
    } else {
      stockBySize[size] = qty;
    }
  }

  const images = Array.isArray(body?.images)
    ? body.images.map((img) => String(img).trim()).filter(Boolean)
    : [];
  if (images.length === 0) {
    errors.push('At least one image path is required.');
  }

  return {
    errors,
    data: {
      name,
      slug,
      description,
      price,
      salePrice,
      category,
      subcategory,
      sizes,
      colors,
      stockBySize,
      images,
      isNewArrival,
    },
  };
}

export function validateOrderInput(body) {
  const errors = [];
  const customerName =
    typeof body?.customerName === 'string' ? body.customerName.trim() : '';
  const customerEmail =
    typeof body?.customerEmail === 'string' ? body.customerEmail.trim().toLowerCase() : '';
  const customerPhone =
    typeof body?.customerPhone === 'string' ? body.customerPhone.trim() : '';
  const shippingAddress =
    typeof body?.shippingAddress === 'string' ? body.shippingAddress.trim() : '';
  const city = typeof body?.city === 'string' ? body.city.trim() : '';
  const postalCode = typeof body?.postalCode === 'string' ? body.postalCode.trim() : '';
  const notes = typeof body?.notes === 'string' ? body.notes.trim() : '';
  const items = Array.isArray(body?.items) ? body.items : [];

  if (customerName.length < 2) errors.push('Full name is required.');
  if (!isValidEmail(customerEmail)) errors.push('Valid email address is required.');
  if (!PHONE_RE.test(customerPhone)) errors.push('Valid phone number is required.');
  if (shippingAddress.length < 6) errors.push('Complete shipping address is required.');
  if (city.length < 2) errors.push('City is required.');
  if (items.length === 0) errors.push('Your shopping bag is empty.');

  const normalizedItems = items.map((item) => ({
    productId: Number(item?.productId),
    size: String(item?.size || '').trim(),
    color: String(item?.color || '').trim(),
    quantity: Number(item?.quantity),
  }));

  for (const item of normalizedItems) {
    if (!Number.isInteger(item.productId) || item.productId <= 0) {
      errors.push('Invalid product in shopping bag.');
    }
    if (!item.size) {
      errors.push('Each item must specify a size.');
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0 || item.quantity > 50) {
      errors.push('Item quantity must be between 1 and 50.');
    }
  }

  return {
    errors,
    data: {
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      city,
      postalCode,
      notes,
      items: normalizedItems,
    },
  };
}
