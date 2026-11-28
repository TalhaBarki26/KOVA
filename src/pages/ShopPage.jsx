import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { getProducts } from '../api';

const ALL_SIZES = ['S', 'M', 'L', 'XL', '28', '30', '32', '34', '36'];
const TEE_SIZES = ['S', 'M', 'L', 'XL'];
const TROUSER_SIZES = ['28', '30', '32', '34', '36'];

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const category = searchParams.get('category') || '';
  const size = searchParams.get('size') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('search') || '';
  const newArrival = searchParams.get('newArrival') || '';
  const onSale = searchParams.get('onSale') || '';

  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    getProducts({
      category,
      size,
      minPrice,
      maxPrice,
      sort,
      search,
      newArrival,
      onSale,
    })
      .then((res) => {
        if (active) setProducts(res.products);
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
  }, [category, size, minPrice, maxPrice, sort, search, newArrival, onSale]);

  function updateParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    if (key === 'category') {
      const allowed =
        value === 't-shirts' ? TEE_SIZES : value === 'trousers' ? TROUSER_SIZES : ALL_SIZES;
      if (size && !allowed.includes(size)) next.delete('size');
    }
    setSearchParams(next);
  }

  function handleSearchChange(val) {
    setSearchInput(val);
    if (val === '' && search !== '') {
      updateParam('search', '');
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    updateParam('search', searchInput.trim());
  }

  function clearFilters() {
    setSearchInput('');
    setSearchParams({});
  }

  const sizeOptions =
    category === 't-shirts' ? TEE_SIZES : category === 'trousers' ? TROUSER_SIZES : ALL_SIZES;

  return (
    <div className="container" style={{ paddingBottom: 72 }}>
      <div className="shop-header">
        <p className="eyebrow">Catalog</p>
        <h1 className="shop-title">
          {category === 't-shirts'
            ? 'T-Shirts'
            : category === 'trousers'
              ? 'Trousers'
              : onSale
                ? 'Archive Sale'
                : newArrival
                  ? 'New Arrivals'
                  : 'All Garments'}
        </h1>
        <p style={{ color: 'var(--muted)', margin: 0, fontSize: 13 }}>
          {loading ? 'Updating catalog...' : `${products.length} items`}
        </p>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <div className="filters-row" style={{ justifyContent: 'space-between' }}>
          <div>
            <span className="field-label" style={{ display: 'block', marginBottom: 6 }}>
              Category
            </span>
            <div className="pill-group">
              <button
                type="button"
                className={`pill ${category === '' ? 'active' : ''}`}
                onClick={() => updateParam('category', '')}
              >
                All
              </button>
              <button
                type="button"
                className={`pill ${category === 't-shirts' ? 'active' : ''}`}
                onClick={() => updateParam('category', 't-shirts')}
              >
                T-Shirts
              </button>
              <button
                type="button"
                className={`pill ${category === 'trousers' ? 'active' : ''}`}
                onClick={() => updateParam('category', 'trousers')}
              >
                Trousers
              </button>
              <button
                type="button"
                className={`pill ${newArrival === 'true' ? 'active' : ''}`}
                onClick={() => updateParam('newArrival', newArrival === 'true' ? '' : 'true')}
              >
                New Arrivals
              </button>
              <button
                type="button"
                className={`pill ${onSale === 'true' ? 'active' : ''}`}
                onClick={() => updateParam('onSale', onSale === 'true' ? '' : 'true')}
              >
                On Sale
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            style={{ display: 'flex', gap: 8, minWidth: 260, flex: '0 1 340px' }}
          >
            <input
              type="search"
              className="input"
              placeholder="Search tees, cargos, denim..."
              aria-label="Search products"
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
            <button type="submit" className="btn btn-sm">
              Search
            </button>
          </form>
        </div>

        <div className="filters-row" style={{ justifyContent: 'space-between' }}>
          <div>
            <span className="field-label" style={{ display: 'block', marginBottom: 6 }}>
              Size
            </span>
            <div className="pill-group">
              <button
                type="button"
                className={`pill ${size === '' ? 'active' : ''}`}
                onClick={() => updateParam('size', '')}
              >
                Any
              </button>
              {sizeOptions.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`pill ${size === sz ? 'active' : ''}`}
                  onClick={() => updateParam('size', size === sz ? '' : sz)}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="filters-row">
            <div className="field-group" style={{ width: 115 }}>
              <label className="field-label" htmlFor="minPrice">
                Min PKR
              </label>
              <input
                id="minPrice"
                type="number"
                min="0"
                className="input"
                placeholder="0"
                value={minPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  updateParam('minPrice', val === '' ? '' : String(Math.max(0, Number(val))));
                }}
              />
            </div>

            <div className="field-group" style={{ width: 115 }}>
              <label className="field-label" htmlFor="maxPrice">
                Max PKR
              </label>
              <input
                id="maxPrice"
                type="number"
                min="0"
                className="input"
                placeholder="15000"
                value={maxPrice}
                onChange={(e) => {
                  const val = e.target.value;
                  updateParam('maxPrice', val === '' ? '' : String(Math.max(0, Number(val))));
                }}
              />
            </div>

            <div className="field-group" style={{ width: 185 }}>
              <label className="field-label" htmlFor="sortSelect">
                Sort
              </label>
              <select
                id="sortSelect"
                className="select"
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              Reset
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && products.length === 0 ? (
        <div className="alert" style={{ textAlign: 'center', padding: 48 }}>
          <p style={{ margin: '0 0 16px' }}>No garments match your current filters.</p>
          <button type="button" className="btn btn-outline btn-sm" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
