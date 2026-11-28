import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Header() {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentSearch = new URLSearchParams(location.search);
  const isShop = location.pathname === '/shop';
  const currentCat = currentSearch.get('category') || '';
  const isSale = currentSearch.get('onSale') === 'true';
  const isNew = currentSearch.get('newArrival') === 'true';

  const isShopAllActive = isShop && !currentCat && !isSale && !isNew;
  const isTeesActive = isShop && currentCat === 't-shirts';
  const isTrousersActive = isShop && currentCat === 'trousers';
  const isSaleActive = isShop && isSale;

  return (
    <>
      <header className="site-header">
        <div className="announcement-bar">
          KOVA ARCHIVE DEMO — CASH ON DELIVERY ONLY — FREE SHIPPING OVER PKR 10,000
        </div>

        <div className="container header-inner">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
          >
            Menu
          </button>

          <nav className="nav-left" aria-label="Primary navigation">
            <Link to="/shop" className={`nav-link ${isShopAllActive ? 'active' : ''}`}>
              Shop All
            </Link>
            <Link to="/shop?category=t-shirts" className={`nav-link ${isTeesActive ? 'active' : ''}`}>
              T-Shirts
            </Link>
            <Link to="/shop?category=trousers" className={`nav-link ${isTrousersActive ? 'active' : ''}`}>
              Trousers
            </Link>
            <Link to="/shop?onSale=true" className={`nav-link ${isSaleActive ? 'active' : ''}`}>
              Sale
            </Link>
          </nav>

          <Link to="/" className="brand-logo" aria-label="KOVA Home">
            KOVA
          </Link>

          <div className="header-actions">
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}
              >
                Admin
              </Link>
            )}
            <Link
              to={user ? '/account' : '/login'}
              className={`nav-link ${location.pathname === '/account' || location.pathname === '/login' ? 'active' : ''}`}
            >
              {user ? 'Account' : 'Login'}
            </Link>
            <Link
              to="/cart"
              className={`nav-link ${location.pathname === '/cart' ? 'active' : ''}`}
            >
              Bag ({itemCount})
            </Link>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <>
          <div className="mobile-drawer-backdrop" onClick={() => setMobileOpen(false)} />
          <aside className="mobile-drawer" aria-label="Mobile navigation">
            <div className="mobile-drawer-header">
              <span className="brand-logo" style={{ fontSize: 16 }}>
                KOVA
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setMobileOpen(false)}
              >
                Close
              </button>
            </div>
            <nav className="mobile-drawer-links">
              <Link to="/" onClick={() => setMobileOpen(false)}>
                Home
              </Link>
              <Link to="/shop" onClick={() => setMobileOpen(false)}>
                Shop All
              </Link>
              <Link to="/shop?category=t-shirts" onClick={() => setMobileOpen(false)}>
                T-Shirts
              </Link>
              <Link to="/shop?category=trousers" onClick={() => setMobileOpen(false)}>
                Trousers
              </Link>
              <Link to="/shop?newArrival=true" onClick={() => setMobileOpen(false)}>
                New Arrivals
              </Link>
              <Link to="/shop?onSale=true" onClick={() => setMobileOpen(false)}>
                Sale
              </Link>
              <Link to="/cart" onClick={() => setMobileOpen(false)}>
                Bag ({itemCount})
              </Link>
              <Link to={user ? '/account' : '/login'} onClick={() => setMobileOpen(false)}>
                {user ? 'My Account' : 'Login / Sign Up'}
              </Link>
              {user?.role === 'admin' && (
                <Link to="/admin" onClick={() => setMobileOpen(false)}>
                  Admin Dashboard
                </Link>
              )}
            </nav>
          </aside>
        </>
      )}
    </>
  );
}
