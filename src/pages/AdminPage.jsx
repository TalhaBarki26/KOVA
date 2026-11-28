import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  adminCreateProduct,
  adminDeleteProduct,
  adminGetOrders,
  adminGetProducts,
  adminGetStats,
  adminUpdateProduct,
  resetDemoData,
  updateOrderStatus,
} from '../api';
import { useAuth } from '../context/AuthContext';
import { assetUrl } from '../utils/assets';
import { formatDate, formatPKR } from '../utils/format';

const TEE_SIZES = ['S', 'M', 'L', 'XL'];
const TROUSER_SIZES = ['28', '30', '32', '34', '36'];
const ORDER_STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'];

function createEmptyProductForm(category = 't-shirts') {
  const sizes = category === 't-shirts' ? TEE_SIZES : TROUSER_SIZES;
  const stockBySize = Object.fromEntries(sizes.map((s) => [s, 10]));
  const defaultImg =
    category === 't-shirts'
      ? 'images/products/heavyweight-boxy-tee-01'
      : 'images/products/ripstop-tactical-cargo-pant';

  return {
    id: null,
    name: '',
    slug: '',
    category,
    subcategory: category === 't-shirts' ? 'Boxy Tee' : 'Cargo',
    price: 4500,
    salePrice: '',
    description: '',
    colorsText: 'Washed Black, Bone',
    imagesText: `${defaultImg}-1.svg, ${defaultImg}-2.svg, ${defaultImg}-3.svg`,
    stockBySize,
    isNewArrival: true,
  };
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('products');
  const [stats, setStats] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(() => createEmptyProductForm('t-shirts'));
  const [formErrors, setFormErrors] = useState({});
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function loadAdminData() {
    setLoadingData(true);
    setError('');
    try {
      const [statsRes, productsRes, ordersRes] = await Promise.all([
        adminGetStats(),
        adminGetProducts(),
        adminGetOrders(),
      ]);
      setStats(statsRes.stats);
      setProducts(productsRes.products);
      setOrders(ordersRes.orders);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAdminData();
    }
  }, [user]);

  if (authLoading) {
    return (
      <div className="container" style={{ padding: '64px 20px', color: 'var(--muted)' }}>
        Checking admin session...
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="container" style={{ padding: '64px 20px' }}>
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          Admin access required. Only administrator accounts can manage products and orders.
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/login" state={{ from: '/admin' }} className="btn btn-sm">
            Go to Login
          </Link>
          <Link to="/shop" className="btn btn-outline btn-sm">
            Back to Shop
          </Link>
        </div>
      </div>
    );
  }

  function openNewProductForm() {
    setForm(createEmptyProductForm('t-shirts'));
    setFormErrors({});
    setShowForm(true);
    setFeedback('');
    setError('');
  }

  function openEditProductForm(product) {
    setForm({
      id: product.id,
      name: product.name,
      slug: product.slug,
      category: product.category,
      subcategory: product.subcategory || '',
      price: product.price,
      salePrice: product.salePrice ?? '',
      description: product.description,
      colorsText: product.colors.join(', '),
      imagesText: product.images.join(', '),
      stockBySize: { ...product.stockBySize },
      isNewArrival: Boolean(product.isNewArrival),
    });
    setFormErrors({});
    setShowForm(true);
    setFeedback('');
    setError('');
  }

  function handleCategoryChange(nextCategory) {
    const sizes = nextCategory === 't-shirts' ? TEE_SIZES : TROUSER_SIZES;
    const nextStock = Object.fromEntries(sizes.map((s) => [s, form.stockBySize[s] ?? 10]));
    setForm((prev) => ({
      ...prev,
      category: nextCategory,
      stockBySize: nextStock,
    }));
  }

  function validateProductForm(colors, images) {
    const next = {};
    const priceNum = Number(form.price);
    const saleNum = form.salePrice === '' ? null : Number(form.salePrice);

    if (form.name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (form.description.trim().length < 10) {
      next.description = 'Description must be at least 10 characters.';
    }
    if (!Number.isInteger(priceNum) || priceNum <= 0) {
      next.price = 'Price must be a positive whole number (PKR).';
    }
    if (
      saleNum !== null &&
      (!Number.isInteger(saleNum) || saleNum <= 0 || saleNum >= priceNum)
    ) {
      next.salePrice = 'Sale price must be a positive integer lower than regular price.';
    }
    if (colors.length === 0) next.colorsText = 'Enter at least one color.';
    if (images.length === 0) next.imagesText = 'Enter at least one local image path.';

    for (const [sz, rawQty] of Object.entries(form.stockBySize)) {
      const qty = Number(rawQty);
      if (!Number.isInteger(qty) || qty < 0) {
        next.stock = `Stock for size ${sz} must be 0 or higher.`;
        break;
      }
    }

    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSaveProduct(e) {
    e.preventDefault();
    setError('');
    setFeedback('');

    const sizes = Object.keys(form.stockBySize);
    const colors = form.colorsText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const images = form.imagesText
      .split(',')
      .map((i) => i.trim().replace(/^\/+/, ''))
      .filter(Boolean);

    if (!validateProductForm(colors, images)) return;

    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      category: form.category,
      subcategory: form.subcategory.trim(),
      price: Number(form.price),
      salePrice: form.salePrice === '' ? null : Number(form.salePrice),
      description: form.description.trim(),
      sizes,
      colors,
      stockBySize: Object.fromEntries(
        sizes.map((sz) => [sz, Math.max(0, parseInt(form.stockBySize[sz] ?? 0, 10) || 0)])
      ),
      images,
      isNewArrival: form.isNewArrival,
    };

    setSavingProduct(true);
    try {
      if (form.id) {
        await adminUpdateProduct(form.id, payload);
        setFeedback(`Updated "${payload.name}".`);
      } else {
        await adminCreateProduct(payload);
        setFeedback(`Created "${payload.name}".`);
      }
      setShowForm(false);
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleDeleteProduct(id) {
    setError('');
    setFeedback('');
    try {
      await adminDeleteProduct(id);
      setConfirmDeleteId(null);
      setFeedback('Product deleted.');
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleOrderStatusChange(orderId, status) {
    setError('');
    setFeedback('');
    try {
      const res = await updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      const statsRes = await adminGetStats();
      setStats(statsRes.stats);
      setFeedback(`Order ${res.order.orderNumber} marked as ${status}.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleResetDemoData() {
    setResetting(true);
    setError('');
    setFeedback('');
    try {
      await resetDemoData();
      setConfirmReset(false);
      setShowForm(false);
      await loadAdminData();
      setFeedback('Demo data reset to initial seed.');
    } catch (err) {
      setError(err.message);
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="container" style={{ paddingBottom: 72 }}>
      <div
        className="shop-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <p className="eyebrow">Operations</p>
          <h1 className="shop-title">Admin Dashboard</h1>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div className="pill-group">
            <button
              type="button"
              className={`pill ${activeTab === 'products' ? 'active' : ''}`}
              onClick={() => setActiveTab('products')}
            >
              Products ({products.length})
            </button>
            <button
              type="button"
              className={`pill ${activeTab === 'orders' ? 'active' : ''}`}
              onClick={() => setActiveTab('orders')}
            >
              Orders ({orders.length})
            </button>
          </div>

          {confirmReset ? (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                disabled={resetting}
                onClick={handleResetDemoData}
              >
                {resetting ? 'Resetting...' : 'Confirm Reset'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={resetting}
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setConfirmReset(true)}
            >
              Reset Demo Data
            </button>
          )}
        </div>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Products</div>
            <div className="stat-value">{stats.totalProducts}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Low Stock</div>
            <div className="stat-value">{stats.lowStockCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.totalOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-value">{stats.pendingOrders}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Revenue</div>
            <div className="stat-value">{formatPKR(stats.revenue)}</div>
          </div>
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" style={{ marginBottom: 20 }}>
          {feedback}
        </div>
      )}
      {error && (
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          {error}
        </div>
      )}

      {loadingData ? (
        <p style={{ color: 'var(--muted)' }}>Loading admin data...</p>
      ) : activeTab === 'products' ? (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 16,
            }}
          >
            <h2 className="section-title">Catalog & Stock</h2>
            <button type="button" className="btn btn-sm" onClick={openNewProductForm}>
              + Add Product
            </button>
          </div>

          {showForm && (
            <form
              onSubmit={handleSaveProduct}
              noValidate
              style={{
                border: '1px solid var(--border-strong)',
                background: 'var(--surface)',
                padding: 24,
                marginBottom: 24,
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                  {form.id ? `Edit: ${form.name}` : 'New Product'}
                </h3>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 14,
                }}
              >
                <div className="field-group">
                  <label className="field-label" htmlFor="prodName">
                    Name *
                  </label>
                  <input
                    id="prodName"
                    className="input"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  />
                  {formErrors.name && <span className="field-error">{formErrors.name}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="prodSlug">
                    Slug (auto if blank)
                  </label>
                  <input
                    id="prodSlug"
                    className="input"
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="heavyweight-boxy-tee"
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="prodCategory">
                    Category *
                  </label>
                  <select
                    id="prodCategory"
                    className="select"
                    value={form.category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    <option value="t-shirts">T-Shirts</option>
                    <option value="trousers">Trousers</option>
                  </select>
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="prodSubcategory">
                    Subcategory
                  </label>
                  <input
                    id="prodSubcategory"
                    className="input"
                    value={form.subcategory}
                    onChange={(e) => setForm((p) => ({ ...p, subcategory: e.target.value }))}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="prodPrice">
                    Price (PKR) *
                  </label>
                  <input
                    id="prodPrice"
                    type="number"
                    min="1"
                    className="input"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                  />
                  {formErrors.price && <span className="field-error">{formErrors.price}</span>}
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="prodSalePrice">
                    Sale Price (PKR, optional)
                  </label>
                  <input
                    id="prodSalePrice"
                    type="number"
                    min="1"
                    className="input"
                    value={form.salePrice}
                    onChange={(e) => setForm((p) => ({ ...p, salePrice: e.target.value }))}
                  />
                  {formErrors.salePrice && (
                    <span className="field-error">{formErrors.salePrice}</span>
                  )}
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="prodDesc">
                  Description *
                </label>
                <textarea
                  id="prodDesc"
                  rows={2}
                  className="textarea"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
                {formErrors.description && (
                  <span className="field-error">{formErrors.description}</span>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                  gap: 14,
                }}
              >
                <div className="field-group">
                  <label className="field-label" htmlFor="prodColors">
                    Colors (comma-separated) *
                  </label>
                  <input
                    id="prodColors"
                    className="input"
                    value={form.colorsText}
                    onChange={(e) => setForm((p) => ({ ...p, colorsText: e.target.value }))}
                  />
                  {formErrors.colorsText && (
                    <span className="field-error">{formErrors.colorsText}</span>
                  )}
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="prodImages">
                    Image Paths (comma-separated, relative) *
                  </label>
                  <input
                    id="prodImages"
                    className="input"
                    value={form.imagesText}
                    onChange={(e) => setForm((p) => ({ ...p, imagesText: e.target.value }))}
                  />
                  {formErrors.imagesText && (
                    <span className="field-error">{formErrors.imagesText}</span>
                  )}
                </div>
              </div>

              <div>
                <span className="field-label" style={{ display: 'block', marginBottom: 8 }}>
                  Stock per Size
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                  {Object.keys(form.stockBySize).map((sz) => (
                    <div key={sz} className="field-group" style={{ width: 90 }}>
                      <label className="field-label" htmlFor={`stock-${sz}`}>
                        Size {sz}
                      </label>
                      <input
                        id={`stock-${sz}`}
                        type="number"
                        min="0"
                        className="input"
                        value={form.stockBySize[sz]}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            stockBySize: { ...p.stockBySize, [sz]: e.target.value },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
                {formErrors.stock && <span className="field-error">{formErrors.stock}</span>}
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input
                  type="checkbox"
                  checked={form.isNewArrival}
                  onChange={(e) => setForm((p) => ({ ...p, isNewArrival: e.target.checked }))}
                />
                Mark as New Arrival
              </label>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-sm" disabled={savingProduct}>
                  {savingProduct ? 'Saving...' : form.id ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          )}

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Flags</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={assetUrl(p.images?.[0])}
                          alt=""
                          style={{
                            width: 42,
                            height: 52,
                            objectFit: 'cover',
                            border: '1px solid var(--border)',
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 500 }}>{p.name}</div>
                          <div
                            style={{
                              fontSize: 11,
                              color: 'var(--muted)',
                              fontFamily: 'var(--font-mono)',
                            }}
                          >
                            {p.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>
                      {p.salePrice ? (
                        <>
                          <span style={{ color: 'var(--sale)' }}>{formatPKR(p.salePrice)}</span>
                          <div
                            style={{
                              fontSize: 11,
                              color: 'var(--muted)',
                              textDecoration: 'line-through',
                            }}
                          >
                            {formatPKR(p.price)}
                          </div>
                        </>
                      ) : (
                        formatPKR(p.price)
                      )}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                      <strong>{p.totalStock}</strong> total
                      <div style={{ color: 'var(--muted)', fontSize: 11 }}>
                        {Object.entries(p.stockBySize)
                          .map(([sz, q]) => `${sz}:${q}`)
                          .join(' ')}
                      </div>
                    </td>
                    <td>
                      {p.isNewArrival && <span className="badge badge-new">New</span>}{' '}
                      {p.salePrice && <span className="badge badge-sale">Sale</span>}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => openEditProductForm(p)}
                        >
                          Edit
                        </button>
                        {confirmDeleteId === p.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => handleDeleteProduct(p.id)}
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setConfirmDeleteId(p.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div>
          <h2 className="section-title" style={{ marginBottom: 16 }}>
            Customer Orders
          </h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="nowrap" style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                      <Link
                        to={`/order-confirmation/${order.orderNumber}`}
                        style={{ textDecoration: 'underline' }}
                      >
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td>
                      <div>{order.customerName}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                        {order.customerEmail} · {order.city}
                      </div>
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {order.items.map((item) => (
                        <div key={item.id}>
                          {item.productName} ({item.size}) × {item.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="nowrap" style={{ fontFamily: 'var(--font-mono)' }}>
                      {formatPKR(order.total)}
                    </td>
                    <td className="nowrap" style={{ fontSize: 12, color: 'var(--muted)' }}>
                      {formatDate(order.createdAt)}
                    </td>
                    <td>
                      <select
                        aria-label={`Status for ${order.orderNumber}`}
                        className="select"
                        style={{ minWidth: 130, padding: '6px 8px', fontSize: 12 }}
                        value={order.status}
                        onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
