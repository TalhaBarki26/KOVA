import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getOrderByNumber } from '../api';
import { formatDate, formatPKR } from '../utils/format';

export default function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getOrderByNumber(orderNumber)
      .then((res) => {
        if (active) setOrder(res.order);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [orderNumber]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '64px 20px', color: 'var(--muted)' }}>
        Loading order confirmation...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container" style={{ padding: '64px 20px' }}>
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          {error || 'Order not found.'}
        </div>
        <Link to="/shop" className="btn btn-outline btn-sm">
          Back to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '48px 20px 80px', maxWidth: 780 }}>
      <div className="alert alert-success" style={{ marginBottom: 28 }}>
        <p className="eyebrow" style={{ color: 'var(--success)', marginBottom: 4 }}>
          Demo Order Confirmed
        </p>
        <h1 style={{ margin: '0 0 8px', fontSize: 26, fontWeight: 500 }}>
          Thank you, {order.customerName}.
        </h1>
        <p style={{ margin: 0 }}>
          Order Number: <strong style={{ fontFamily: 'var(--font-mono)' }}>{order.orderNumber}</strong> · Placed on{' '}
          {formatDate(order.createdAt)}
        </p>
      </div>

      <div className="order-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <div>
            <div className="field-label">Shipping To</div>
            <div style={{ marginTop: 4 }}>
              {order.customerName} ({order.customerPhone})
              <br />
              {order.shippingAddress}, {order.city} {order.postalCode}
            </div>
          </div>
          <div>
            <div className="field-label">Payment & Status</div>
            <div style={{ marginTop: 6, display: 'flex', gap: 8 }}>
              <span className="status-pill">{order.paymentMethod}</span>
              <span className={`status-pill status-${order.status}`}>{order.status}</span>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {order.items.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
              <span>
                {item.productName} ({item.size}, {item.color}) × {item.quantity}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)' }}>
                {formatPKR(item.unitPrice * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div style={{ borderTop: '1px solid var(--border)', marginTop: 16, paddingTop: 14 }}>
          <div className="summary-row">
            <span>Subtotal</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>{formatPKR(order.subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>
              {order.shippingFee === 0 ? 'FREE' : formatPKR(order.shippingFee)}
            </span>
          </div>
          <div className="summary-row summary-total" style={{ marginTop: 8 }}>
            <span>Total Due on Delivery</span>
            <span style={{ fontFamily: 'var(--font-mono)' }}>{formatPKR(order.total)}</span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <Link to="/shop" className="btn">
          Continue Shopping
        </Link>
        <Link to="/account" className="btn btn-outline">
          View Order History
        </Link>
      </div>
    </div>
  );
}
