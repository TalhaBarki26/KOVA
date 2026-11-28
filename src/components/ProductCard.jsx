import { Link } from 'react-router-dom';
import { assetUrl } from '../utils/assets';
import { formatPKR } from '../utils/format';

export default function ProductCard({ product }) {
  const primaryImage = assetUrl(product.images?.[0] || '');
  const hoverImage = assetUrl(product.images?.[1] || product.images?.[0] || '');
  const isSoldOut = product.totalStock <= 0;

  return (
    <Link to={`/product/${product.slug}`} className="product-card">
      <div className="product-card-media">
        <div className="badge-row">
          {product.isNewArrival && <span className="badge badge-new">New</span>}
          {product.salePrice && <span className="badge badge-sale">Sale</span>}
          {isSoldOut && <span className="badge">Sold Out</span>}
        </div>
        <img src={primaryImage} alt={product.name} className="img-primary" loading="lazy" />
        {hoverImage && hoverImage !== primaryImage && (
          <img src={hoverImage} alt="" aria-hidden="true" className="img-hover" loading="lazy" />
        )}
      </div>

      <div className="product-card-meta">
        <div className="product-card-top">
          <span className="product-card-title">{product.name}</span>
        </div>
        <div className="product-card-sub">
          {product.subcategory || product.category} · {product.colors?.length || 1} colors
        </div>
        <div className="price-block">
          {product.salePrice ? (
            <>
              <span className="price-sale">{formatPKR(product.salePrice)}</span>
              <span className="price-strike">{formatPKR(product.price)}</span>
            </>
          ) : (
            <span>{formatPKR(product.price)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
