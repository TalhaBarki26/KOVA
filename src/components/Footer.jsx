import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <div className="brand-logo" style={{ fontSize: 16, marginBottom: 12 }}>
            KOVA
          </div>
          <p style={{ color: 'var(--muted)', fontSize: 13, maxWidth: '40ch', margin: 0 }}>
            Minimal everyday streetwear silhouettes built as a personal frontend learning project.
            Original fictional catalog, local SVG imagery, and browser-persisted demo data.
          </p>
        </div>

        <div>
          <p className="eyebrow">Catalog</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <Link to="/shop">All Garments</Link>
            <Link to="/shop?category=t-shirts">T-Shirts</Link>
            <Link to="/shop?category=trousers">Trousers</Link>
            <Link to="/shop?newArrival=true">New Arrivals</Link>
            <Link to="/shop?onSale=true">Archive Sale</Link>
          </div>
        </div>

        <div>
          <p className="eyebrow">Account & Info</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <Link to="/account">Order History</Link>
            <Link to="/cart">Shopping Bag</Link>
            <Link to="/login">Customer Login</Link>
            <Link to="/admin">Admin Dashboard</Link>
          </div>
        </div>
      </div>

      <div className="footer-demo-banner">
        Demo store, no real products or payments
      </div>
    </footer>
  );
}
