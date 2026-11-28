import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProducts, placeOrder } from '../api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatPKR } from '../utils/format';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, shippingFee, total, clearCart, syncWithCatalog } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    shippingAddress: '',
    city: '',
    postalCode: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || '',
        customerEmail: prev.customerEmail || user.email || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (items.length === 0) return;
    getProducts()
      .then((res) => {
        if (active) syncWithCatalog(res.products);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (items.length === 0) {
    return (
      <div className="container" style={{ padding: '64px 20px' }}>
        <div className="alert" style={{ textAlign: 'center', padding: 48 }}>
          <p style={{ margin: '0 0 16px' }}>Your bag is empty. Add garments before checking out.</p>
          <Link to="/shop" className="btn">
            Return to Shop
          </Link>
        </div>
      </div>
    );
  }

  function validate() {
    const next = {};
    if (form.customerName.trim().length < 2) {
      next.customerName = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail.trim())) {
      next.customerEmail = 'Please enter a valid email address.';
    }
    if (!/^[0-9+\-\s()]{7,20}$/.test(form.customerPhone.trim())) {
      next.customerPhone = 'Please enter a valid phone number (7–20 digits).';
    }
    if (form.shippingAddress.trim().length < 6) {
      next.shippingAddress = 'Please enter your complete street address.';
    }
    if (form.city.trim().length < 2) {
      next.city = 'City is required.';
    }
    if (form.postalCode.trim() && !/^[A-Za-z0-9\-\s]{3,12}$/.test(form.postalCode.trim())) {
      next.postalCode = 'Postal code format is invalid.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        items: items.map((item) => ({
          productId: item.productId,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
        })),
      };
      const res = await placeOrder(payload);
      clearCart();
      navigate(`/order-confirmation/${res.order.orderNumber}`);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  }

  return (
    <div className="container">
      <div className="shop-header">
        <p className="eyebrow">Cash on Delivery</p>
        <h1 className="shop-title">Checkout</h1>
      </div>

      <div className="two-col-layout">
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {apiError && <div className="alert alert-error">{apiError}</div>}

          <div className="field-group">
            <label className="field-label" htmlFor="customerName">
              Full Name *
            </label>
            <input
              id="customerName"
              className="input"
              value={form.customerName}
              onChange={(e) => updateField('customerName', e.target.value)}
              placeholder="Ayaan Tariq"
            />
            {errors.customerName && <span className="field-error">{errors.customerName}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="customerEmail">
                Email *
              </label>
              <input
                id="customerEmail"
                type="email"
                className="input"
                value={form.customerEmail}
                onChange={(e) => updateField('customerEmail', e.target.value)}
                placeholder="you@example.com"
              />
              {errors.customerEmail && <span className="field-error">{errors.customerEmail}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="customerPhone">
                Phone Number *
              </label>
              <input
                id="customerPhone"
                className="input"
                value={form.customerPhone}
                onChange={(e) => updateField('customerPhone', e.target.value)}
                placeholder="+92 300 1234567"
              />
              {errors.customerPhone && <span className="field-error">{errors.customerPhone}</span>}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="shippingAddress">
              Street Address *
            </label>
            <input
              id="shippingAddress"
              className="input"
              value={form.shippingAddress}
              onChange={(e) => updateField('shippingAddress', e.target.value)}
              placeholder="House 14, Street 7, Gulberg III"
            />
            {errors.shippingAddress && <span className="field-error">{errors.shippingAddress}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="city">
                City *
              </label>
              <input
                id="city"
                className="input"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Lahore"
              />
              {errors.city && <span className="field-error">{errors.city}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="postalCode">
                Postal Code
              </label>
              <input
                id="postalCode"
                className="input"
                value={form.postalCode}
                onChange={(e) => updateField('postalCode', e.target.value)}
                placeholder="54660"
              />
              {errors.postalCode && <span className="field-error">{errors.postalCode}</span>}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="notes">
              Delivery Notes (Optional)
            </label>
            <textarea
              id="notes"
              rows={2}
              className="textarea"
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Any delivery instructions..."
            />
          </div>

          <div className="alert">
            <strong>Payment Method: Cash on Delivery (COD)</strong>
            <div style={{ color: 'var(--muted)', marginTop: 4 }}>
              No online payment or card details required. This is a non-commercial demo order.
            </div>
          </div>

          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? 'Placing Order...' : `Place COD Order — ${formatPKR(total)}`}
          </button>
        </form>

        <aside className="summary-box">
          <h2 className="section-title">Items ({items.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {items.map((item) => (
              <div key={item.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }}>
                <div>
                  <div style={{ fontWeight: 500 }}>{item.name}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                    {item.size} · {item.color} × {item.quantity}
                  </div>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)' }}>
                  {formatPKR(item.unitPrice * item.quantity)}
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="summary-row">
              <span>Subtotal</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatPKR(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                {shippingFee === 0 ? 'FREE' : formatPKR(shippingFee)}
              </span>
            </div>
            <div className="summary-row summary-total">
              <span>Total (COD)</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatPKR(total)}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
