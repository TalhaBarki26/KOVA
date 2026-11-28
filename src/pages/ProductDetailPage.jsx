import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { getProduct } from '../api';
import { assetUrl } from '../utils/assets';
import { formatPKR } from '../utils/format';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem, getVariantQtyInCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState('');
  const [cartWarning, setCartWarning] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setAddedFeedback('');
    setCartWarning('');
    setActiveImage(0);
    setQuantity(1);

    getProduct(slug)
      .then((res) => {
        if (!active) return;
        const p = res.product;
        setProduct(p);
        setSelectedColor(p.colors?.[0] || '');
        const firstInStockSize =
          p.sizes?.find((sz) => Number(p.stockBySize?.[sz] ?? 0) > 0) || p.sizes?.[0] || '';
        setSelectedSize(firstInStockSize);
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
  }, [slug]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '64px 20px', color: 'var(--muted)' }}>
        Loading garment details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: '64px 20px' }}>
        <div className="alert alert-error" style={{ marginBottom: 20 }}>
          {error || 'Product not found.'}
        </div>
        <Link to="/shop" className="btn btn-outline btn-sm">
          Back to Shop
        </Link>
      </div>
    );
  }

  const sizeStock = Number(product.stockBySize?.[selectedSize] ?? 0);
  const inBagForSize = getVariantQtyInCart(product.id, selectedSize);
  const remainingAddable = Math.max(0, sizeStock - inBagForSize);
  const images = product.images?.length ? product.images.map(assetUrl) : [''];

  function handleSelectSize(sz) {
    setSelectedSize(sz);
    setQuantity(1);
    setAddedFeedback('');
    setCartWarning('');
  }

  function handleAddToCart() {
    setAddedFeedback('');
    setCartWarning('');
    if (sizeStock <= 0) return;

    const result = addItem(product, selectedSize, selectedColor, quantity);
    if (!result.added) {
      setCartWarning(result.reason);
      return;
    }

    setQuantity(1);
    if (result.clamped) {
      setAddedFeedback(
        `Added ${result.quantityAdded} × ${product.name} (${selectedSize}) to bag (reached available stock limit).`
      );
    } else {
      setAddedFeedback(`Added ${result.quantityAdded} × ${product.name} (${selectedSize}) to bag.`);
    }
  }

  return (
    <div className="container">
      <div style={{ paddingTop: 24, fontSize: 12, color: 'var(--muted)', letterSpacing: '0.06em' }}>
        <Link to="/">Home</Link> /{' '}
        <Link to={`/shop?category=${product.category}`}>{product.category}</Link> /{' '}
        <span style={{ color: 'var(--ink)' }}>{product.name}</span>
      </div>

      <div className="pdp-grid">
        {/* Gallery */}
        <div>
          <div className="gallery-main">
            <img src={images[activeImage] || images[0]} alt={`${product.name} view ${activeImage + 1}`} />
          </div>
          <div className="gallery-thumbs">
            {images.map((imgUrl, idx) => (
              <button
                key={imgUrl + idx}
                type="button"
                className={`gallery-thumb ${activeImage === idx ? 'active' : ''}`}
                onClick={() => setActiveImage(idx)}
                aria-label={`View image ${idx + 1}`}
              >
                <img src={imgUrl} alt={`${product.name} thumbnail ${idx + 1}`} />
              </button>
            ))}
          </div>
        </div>

        {/* Info & Controls */}
        <div className="pdp-info">
          <div>
            <p className="eyebrow">
              {product.subcategory || product.category}
              {product.isNewArrival ? ' · New Arrival' : ''}
            </p>
            <h1 className="pdp-title">{product.name}</h1>
          </div>

          <div className="price-block" style={{ fontSize: 18 }}>
            {product.salePrice ? (
              <>
                <span className="price-sale">{formatPKR(product.salePrice)}</span>
                <span className="price-strike" style={{ fontSize: 15 }}>
                  {formatPKR(product.price)}
                </span>
              </>
            ) : (
              <span>{formatPKR(product.price)}</span>
            )}
          </div>

          <p className="pdp-description">{product.description}</p>

          {/* Color Selector */}
          <div>
            <span className="field-label" style={{ display: 'block', marginBottom: 8 }}>
              Color: <strong style={{ color: 'var(--ink)' }}>{selectedColor}</strong>
            </span>
            <div className="pill-group">
              {product.colors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`pill ${selectedColor === color ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedColor(color);
                    setAddedFeedback('');
                    setCartWarning('');
                  }}
                >
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="field-label">
                Size: <strong style={{ color: 'var(--ink)' }}>{selectedSize}</strong>
              </span>
              <span
                className={`stock-status ${
                  sizeStock === 0 ? 'stock-out' : sizeStock <= 5 ? 'stock-low' : 'stock-ok'
                }`}
              >
                {sizeStock === 0
                  ? 'Out of stock'
                  : sizeStock <= 5
                    ? `Low stock (${sizeStock} left)`
                    : `In stock (${sizeStock} available)`}
              </span>
            </div>

            <div className="pill-group">
              {product.sizes.map((sz) => {
                const qty = Number(product.stockBySize?.[sz] ?? 0);
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={qty <= 0}
                    className={`pill ${selectedSize === sz ? 'active' : ''}`}
                    onClick={() => handleSelectSize(sz)}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Add to Cart */}
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="qty-control">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1 || remainingAddable <= 0}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span>{remainingAddable <= 0 ? 0 : quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= remainingAddable || remainingAddable <= 0}
                onClick={() => setQuantity((q) => Math.min(remainingAddable, q + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn"
              style={{ flex: 1, minWidth: 200 }}
              disabled={sizeStock <= 0 || remainingAddable <= 0}
              onClick={handleAddToCart}
            >
              {sizeStock <= 0
                ? 'Out of Stock'
                : remainingAddable <= 0
                  ? 'Max in Bag'
                  : 'Add to Bag'}
            </button>
          </div>

          {cartWarning && <div className="alert alert-error">{cartWarning}</div>}

          {addedFeedback && (
            <div
              className="alert alert-success"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span>{addedFeedback}</span>
              <Link to="/cart" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                View Bag
              </Link>
            </div>
          )}

          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 18,
              fontSize: 13,
              color: 'var(--muted)',
            }}
          >
            <div>• Cash on Delivery available nationwide (demo flow)</div>
            <div>• Free shipping on orders over PKR 10,000</div>
          </div>
        </div>
      </div>
    </div>
  );
}
