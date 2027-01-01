import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Sprout, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CROP_CATEGORIES, formatQty } from '../utils/format.js';
import { CropCard } from '../components/CropCard.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { OrderModal } from '../components/OrderModal.jsx';

export function MarketplacePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState('newest');
  const [showSoldOut, setShowSoldOut] = useState(false);

  const [selectedCrop, setSelectedCrop] = useState(null);

  // Debounce search typing slightly so API calls stay snappy
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchCrops = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        status: showSoldOut ? 'all' : 'available',
        sort,
      };
      if (search) params.search = search;
      if (category !== 'all') params.category = category;
      if (maxPrice !== '') params.maxPrice = maxPrice;

      const res = await api.get('/crops', { params });
      setCrops(res.data.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load crop listings.'));
    } finally {
      setLoading(false);
    }
  }, [search, category, maxPrice, sort, showSoldOut]);

  useEffect(() => {
    fetchCrops();
  }, [fetchCrops]);

  const hasActiveFilters =
    Boolean(searchInput) || category !== 'all' || maxPrice !== '' || showSoldOut || sort !== 'newest';

  const resetFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('all');
    setMaxPrice('');
    setSort('newest');
    setShowSoldOut(false);
  };

  const stats = useMemo(() => {
    const availableCount = crops.filter((c) => c.status === 'available').length;
    const totalKg = crops.reduce((sum, c) => sum + Number(c.availableQtyKg || 0), 0);
    const farmerCount = new Set(crops.map((c) => c.farmer?._id || c.farmer)).size;
    return { availableCount, totalKg, farmerCount };
  }, [crops]);

  const handleOrderSuccess = () => {
    setSelectedCrop(null);
    showToast('Order placed! Inventory has been updated.');
    fetchCrops();
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="hero-eyebrow">
              <Sprout size={14} /> Farm-Direct Indian Produce Marketplace
            </span>
            <h1>Fresh harvest straight from local farmers to your door.</h1>
            <p className="hero-copy">
              Transparent per-kilogram pricing with live inventory and zero middlemen. Browse
              crops directly from growers across India and track every order from request to
              delivery.
            </p>
            <div className="hero-cta">
              {user?.role === 'farmer' ? (
                <Link to="/farmer/dashboard" className="btn btn-primary btn-lg">
                  Open Farmer Dashboard
                </Link>
              ) : user?.role === 'buyer' ? (
                <Link to="/my-orders" className="btn btn-primary btn-lg">
                  View My Orders
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">
                    Join as Farmer or Buyer
                  </Link>
                  <Link to="/login" className="btn btn-secondary btn-lg">
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="hero-stats" aria-label="Current marketplace snapshot">
            <div className="hero-stat-card">
              <div className="hero-stat-value">{stats.availableCount}</div>
              <div className="hero-stat-label">Active listings shown</div>
            </div>
            <div className="hero-stat-card">
              <div className="hero-stat-value">{formatQty(stats.totalKg)}</div>
              <div className="hero-stat-label">Fresh stock ready</div>
            </div>
            <div className="hero-stat-card">
              <div className="hero-stat-value">{stats.farmerCount}</div>
              <div className="hero-stat-label">Verified local farmers</div>
            </div>
            <div className="hero-stat-card">
              <div className="hero-stat-value">0%</div>
              <div className="hero-stat-label">Middleman markup</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container section-top">
        <div className="filter-panel">
          <div className="filter-row">
            <div className="input-with-icon">
              <Search size={17} className="input-icon" />
              <input
                id="crop-search"
                name="search"
                type="search"
                className="input"
                placeholder="Search onion, rice, mango..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-label="Search crops by title"
              />
            </div>

            <input
              id="crop-max-price"
              name="maxPrice"
              type="number"
              min="0"
              step="0.01"
              className="input"
              placeholder="Max ₹ / kg"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              aria-label="Maximum price per kg"
            />

            <select
              id="crop-sort"
              name="sort"
              className="select"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort listings"
            >
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="qty_desc">Highest Stock</option>
            </select>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={resetFilters}
              disabled={!hasActiveFilters}
              title="Reset all filters"
            >
              <RotateCcw size={15} /> Reset
            </button>
          </div>

          <div className="chip-row">
            <div className="category-chips" role="group" aria-label="Filter by category">
              <button
                type="button"
                className={`chip ${category === 'all' ? 'active' : ''}`}
                onClick={() => setCategory('all')}
              >
                All Crops
              </button>
              {CROP_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  className={`chip ${category === cat.value ? 'active' : ''}`}
                  onClick={() => setCategory(cat.value)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <label className="toggle-label">
              <input
                type="checkbox"
                checked={showSoldOut}
                onChange={(e) => setShowSoldOut(e.target.checked)}
              />
              Show sold-out listings
            </label>
          </div>
        </div>

        <div className="results-meta">
          <span>
            <SlidersHorizontal
              size={14}
              style={{ display: 'inline', verticalAlign: '-2px', marginRight: '0.35rem' }}
            />
            Showing <strong>{crops.length}</strong> {crops.length === 1 ? 'listing' : 'listings'}
          </span>
          {user?.role === 'buyer' && (
            <span className="text-xs subtle">
              Click <strong>Place Order</strong> on any available crop to reserve stock.
            </span>
          )}
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" aria-label="Loading crops" />
            <p className="muted text-sm">Fetching fresh listings from the market...</p>
          </div>
        ) : error ? (
          <EmptyState
            icon={<Sprout size={22} />}
            title="Could not load marketplace"
            description={error}
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={fetchCrops}>
                Retry
              </button>
            }
          />
        ) : crops.length === 0 ? (
          <EmptyState
            icon={<Search size={22} />}
            title="No matching crops found"
            description="Try clearing your filters or searching with a different keyword."
            action={
              hasActiveFilters && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                  Clear Filters
                </button>
              )
            }
          />
        ) : (
          <div className="crop-grid">
            {crops.map((crop) => (
              <CropCard key={crop._id} crop={crop} user={user} onOrder={setSelectedCrop} />
            ))}
          </div>
        )}
      </section>

      {selectedCrop && (
        <OrderModal
          crop={selectedCrop}
          onClose={() => setSelectedCrop(null)}
          onSuccess={handleOrderSuccess}
        />
      )}
    </>
  );
}
