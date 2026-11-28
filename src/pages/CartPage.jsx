import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getProducts } from '../api';
import { useCart } from '../context/CartContext';
import { assetUrl } from '../utils/assets';
import { formatPKR } from '../utils/format';

export default function CartPage() {
  const { items, subtotal, shippingFee, total, updateQuantity, removeItem, syncWithCatalog } =
    useCart();

  // Keep cart prices and stock bounds synced with latest catalog state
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

  return (
    <div className="container">
      <div className="shop-header">
        <p className="eyebrow">Your Selection</p>
        <h1 className="shop-title">Shopping Bag</h1>
      </div>

      {items.length === 0 ? (
        <div className="alert" style={{ textAlign: 'center', padding: 56, marginBottom: 64 }}>
          <p style={{ margin: '0 0 18px', color: 'var(--muted)' }}>
            Your shopping bag is currently empty.
          </p>
          <Link to="/shop" className="btn">
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="two-col-layout">
          <div className="cart-list">
            {items.map((item) => (
              <div key={item.key} className="cart-item">
                <Link to={`/product/${item.slug}`}>
                  <img src={assetUrl(item.image)} alt={item.name} />
                </Link>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                      <Link to={`/product/${item.slug}`} style={{ fontWeight: 500, fontSize: 15 }}>
                        {item.name}
                      </Link>
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                        Size: {item.size} · Color: {item.color}
                      </div>
                      {(item.unavailable || item.quantity > item.maxStock) && (
                        <div className="field-error" style={{ marginTop: 4 }}>
                          {item.unavailable
                            ? 'Product is no longer available.'
                            : `Only ${item.maxStock} left in stock.`}
                        </div>
                      )}
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14 }}>
                      {formatPKR(item.unitPrice * item.quantity)}
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="qty-control">
                      <button
                        type="button"
                        aria-label={`Decrease quantity for ${item.name}`}
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity for ${item.name}`}
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeItem(item.key)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="summary-box">
            <h2 className="section-title">Order Summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatPKR(subtotal)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping (COD)</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                {shippingFee === 0 ? 'FREE' : formatPKR(shippingFee)}
              </span>
            </div>
            <div className="summary-row summary-total">
              <span>Total</span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{formatPKR(total)}</span>
            </div>
            <Link to="/checkout" className="btn" style={{ width: '100%' }}>
              Proceed to Checkout
            </Link>
            <Link to="/shop" className="btn btn-outline" style={{ width: '100%' }}>
              Continue Shopping
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
