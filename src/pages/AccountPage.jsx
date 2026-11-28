import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { getOrders } from '../api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatPKR } from '../utils/format';

export default function AccountPage() {
  const { user, loading: authLoading, logout } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoadingOrders(true);
    getOrders()
      .then((res) => {
        if (active) setOrders(res.orders);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingOrders(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  if (authLoading) {
    return (
      <div className="container" style={{ padding: '64px 20px', color: 'var(--muted)' }}>
        Loading account...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: '/account' }} replace />;
  }

  async function handleLogout() {
    await logout();
    navigate('/');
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
          <p className="eyebrow">Member Profile</p>
          <h1 className="shop-title">{user.name}</h1>
          <p style={{ color: 'var(--muted)', margin: 0, fontSize: 13 }}>
            {user.email} · Role: {user.role}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          {user.role === 'admin' && (
            <Link to="/admin" className="btn btn-sm">
              Admin Dashboard
            </Link>
          )}
          <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
            Log Out
          </button>
        </div>
      </div>

      <h2 className="section-title" style={{ marginBottom: 20 }}>
        Order History
      </h2>

      {error && <div className="alert alert-error">{error}</div>}

      {loadingOrders ? (
        <p style={{ color: 'var(--muted)' }}>Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="alert" style={{ padding: 36, textAlign: 'center' }}>
          <p style={{ margin: '0 0 14px', color: 'var(--muted)' }}>
            You have not placed any orders yet.
          </p>
          <Link to="/shop" className="btn btn-sm">
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div>
          {orders.map((order) => (
            <div key={order.id} className="order-card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 12,
                  marginBottom: 14,
                }}
              >
                <div>
                  <Link
                    to={`/order-confirmation/${order.orderNumber}`}
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontWeight: 600,
                      textDecoration: 'underline',
                    }}
                  >
                    {order.orderNumber}
                  </Link>
                  <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
                    {formatDate(order.createdAt)} · {order.city}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className={`status-pill status-${order.status}`}>{order.status}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    {formatPKR(order.total)}
                  </span>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid var(--border)',
                  paddingTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: 13,
                }}
              >
                {order.items.map((item) => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>
                      {item.productName} ({item.size}, {item.color}) × {item.quantity}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>
                      {formatPKR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
