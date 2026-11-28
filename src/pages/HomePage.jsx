import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { getProducts } from '../api';
import { assetUrl } from '../utils/assets';

export default function HomePage() {
  const [newArrivals, setNewArrivals] = useState([]);
  const [saleProducts, setSaleProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([getProducts({ newArrival: true }), getProducts({ onSale: true })])
      .then(([newRes, saleRes]) => {
        if (!active) return;
        setNewArrivals(newRes.products.slice(0, 4));
        setSaleProducts(saleRes.products.slice(0, 4));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Banner */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">Autumn / Winter Archive</p>
            <h1 className="hero-title">Form follows fabric. Minimal urban essentials.</h1>
            <p className="hero-subtitle">
              Heavyweight boxy jersey tees and wide-silhouette utility trousers designed for clean
              everyday layering. Local browser demo store with Cash on Delivery checkout.
            </p>
            <div className="hero-cta-row">
              <Link to="/shop" className="btn">
                Shop Collection
              </Link>
              <Link to="/shop?newArrival=true" className="btn btn-outline">
                New Arrivals
              </Link>
            </div>
          </div>

          <div className="hero-visual">
            <img
              src={assetUrl('images/hero-editorial.svg')}
              alt="KOVA minimal streetwear collection preview"
            />
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">New Arrivals</h2>
            <Link to="/shop?newArrival=true" className="section-link">
              View All
            </Link>
          </div>
          {loading ? (
            <p style={{ color: 'var(--muted)' }}>Loading collection...</p>
          ) : (
            <div className="product-grid">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Categories */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Featured Categories</h2>
            <Link to="/shop" className="section-link">
              Browse Catalog
            </Link>
          </div>
          <div className="category-grid">
            <Link to="/shop?category=t-shirts" className="category-card">
              <div>
                <p className="eyebrow">12 Silhouettes</p>
                <h3>Heavyweight T-Shirts</h3>
                <p>Boxy, mockneck, washed, and essential cotton jersey cuts in S–XL.</p>
                <span className="btn btn-outline btn-sm">Shop T-Shirts</span>
              </div>
              <img
                src={assetUrl('images/products/heavyweight-boxy-tee-01-1.svg')}
                alt="T-Shirts category"
              />
            </Link>

            <Link to="/shop?category=trousers" className="category-card">
              <div>
                <p className="eyebrow">10 Silhouettes</p>
                <h3>Utility & Wide Trousers</h3>
                <p>Ripstop cargos, pleated chinos, joggers, and relaxed denim in 28–36.</p>
                <span className="btn btn-outline btn-sm">Shop Trousers</span>
              </div>
              <img
                src={assetUrl('images/products/ripstop-tactical-cargo-pant-1.svg')}
                alt="Trousers category"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Sale Section */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Archive Sale</h2>
            <Link to="/shop?onSale=true" className="section-link">
              Shop Sale
            </Link>
          </div>
          {!loading && (
            <div className="product-grid">
              {saleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
