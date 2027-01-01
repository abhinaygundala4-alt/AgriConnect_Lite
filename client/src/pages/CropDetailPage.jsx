import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, MapPin, Package, ShoppingCart, User as UserIcon } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatINR, formatQty } from '../utils/format.js';
import { CategoryIcon } from '../components/CategoryIcon.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function CropDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quantityKg, setQuantityKg] = useState('10');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');

  const fetchCrop = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/crops/${id}`);
      const data = res.data.data;
      setCrop(data);
      setQuantityKg(data.availableQtyKg >= 10 ? '10' : String(data.availableQtyKg || ''));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Crop listing not found.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchCrop();
  }, [fetchCrop]);

  const handleOrder = async (e) => {
    e.preventDefault();
    if (!crop) return;
    setOrderError('');

    const qty = Number(quantityKg);
    if (Number.isNaN(qty) || qty <= 0 || qty > crop.availableQtyKg) {
      setOrderError(`Please enter a quantity between 0.01 and ${crop.availableQtyKg} kg.`);
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/orders', { cropId: crop._id, quantityKg: qty });
      showToast('Order placed successfully!');
      navigate('/my-orders');
    } catch (err) {
      setOrderError(getApiErrorMessage(err, 'Could not place order.'));
      fetchCrop();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '3rem 1.25rem' }}>
        <div className="state-box">
          <div className="spinner" aria-label="Loading crop details" />
          <p className="muted text-sm">Loading produce details...</p>
        </div>
      </div>
    );
  }

  if (error || !crop) {
    return (
      <div className="container" style={{ padding: '2rem 1.25rem' }}>
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> Back to Marketplace
        </Link>
        <EmptyState
          title="Listing unavailable"
          description={error || 'This crop listing may have been removed.'}
          action={
            <Link to="/" className="btn btn-primary btn-sm">
              Browse Marketplace
            </Link>
          }
        />
      </div>
    );
  }

  const isAvailable = crop.status === 'available' && crop.availableQtyKg > 0;
  const farmerId = crop.farmer?._id || crop.farmer;
  const isOwner = user?.role === 'farmer' && farmerId === user?.id;
  const qtyNum = Number(quantityKg);
  const validQty = !Number.isNaN(qtyNum) && qtyNum > 0 && qtyNum <= crop.availableQtyKg;
  const estimatedTotal = validQty ? Number((qtyNum * crop.pricePerKg).toFixed(2)) : 0;

  return (
    <div className="container">
      <Link to="/" className="back-link">
        <ArrowLeft size={16} /> Back to Marketplace
      </Link>

      <div className="detail-grid">
        <article className="card" style={{ overflow: 'hidden' }}>
          <div className={`detail-hero crop-card-banner cat-${crop.category}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="crop-cat-tag">
                <CategoryIcon category={crop.category} size={15} />
                {crop.category}
              </span>
              <StatusBadge status={isAvailable ? 'available' : 'sold_out'} />
            </div>
            <div>
              <h1
                className="display-title"
                style={{ fontSize: 'clamp(1.5rem, 3vw, 2.15rem)', color: 'var(--text)' }}
              >
                {crop.title}
              </h1>
            </div>
            <span className="crop-banner-icon" aria-hidden="true">
              <CategoryIcon category={crop.category} size={86} />
            </span>
          </div>

          <div className="detail-body">
            <div className="detail-info-grid">
              <div className="info-tile">
                <div className="info-tile-label">Rate per kg</div>
                <div className="info-tile-value" style={{ color: 'var(--primary)' }}>
                  {formatINR(crop.pricePerKg)} / kg
                </div>
              </div>
              <div className="info-tile">
                <div className="info-tile-label">Available Stock</div>
                <div className="info-tile-value">
                  <Package
                    size={15}
                    style={{ display: 'inline', verticalAlign: '-2px', marginRight: '0.35rem' }}
                  />
                  {formatQty(crop.availableQtyKg)}
                </div>
              </div>
              <div className="info-tile">
                <div className="info-tile-label">Harvest Date</div>
                <div className="info-tile-value">
                  <Calendar
                    size={15}
                    style={{ display: 'inline', verticalAlign: '-2px', marginRight: '0.35rem' }}
                  />
                  {formatDate(crop.harvestDate)}
                </div>
              </div>
              <div className="info-tile">
                <div className="info-tile-label">Farm Location</div>
                <div className="info-tile-value">
                  <MapPin
                    size={15}
                    style={{ display: 'inline', verticalAlign: '-2px', marginRight: '0.35rem' }}
                  />
                  {crop.location}
                </div>
              </div>
            </div>

            <div className="info-tile">
              <div className="info-tile-label">Listed by Farmer</div>
              <div
                className="info-tile-value"
                style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <UserIcon size={16} />
                {crop.farmer?.name || 'Local Farmer'}
                <span className="muted text-sm" style={{ fontWeight: 500 }}>
                  • {crop.farmer?.location || crop.location}
                </span>
              </div>
            </div>
          </div>
        </article>

        <aside className="card order-box">
          <h2 style={{ fontSize: '1.2rem' }}>Order Summary</h2>

          {user?.role === 'buyer' ? (
            isAvailable ? (
              <form
                onSubmit={handleOrder}
                style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
              >
                {orderError && (
                  <div className="form-error" role="alert">
                    {orderError}
                  </div>
                )}

                <div className="field">
                  <label htmlFor="detail-qty">Quantity to order (kg)</label>
                  <input
                    id="detail-qty"
                    type="number"
                    step="0.01"
                    min="0.01"
                    max={crop.availableQtyKg}
                    className="input"
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(e.target.value)}
                    required
                  />
                </div>

                <div className="price-breakdown">
                  <div className="price-breakdown-row">
                    <span>Unit Price</span>
                    <span>{formatINR(crop.pricePerKg)} / kg</span>
                  </div>
                  <div className="price-breakdown-row">
                    <span>Quantity</span>
                    <span>{validQty ? formatQty(qtyNum) : '—'}</span>
                  </div>
                  <div className="price-breakdown-row total">
                    <span>Total</span>
                    <span>{formatINR(estimatedTotal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg btn-block"
                  disabled={submitting || !validQty}
                >
                  <ShoppingCart size={17} />
                  {submitting ? 'Placing order...' : 'Place Direct Order'}
                </button>
                <p className="text-xs subtle">
                  Stock is deducted atomically in MongoDB when your order is created.
                </p>
              </form>
            ) : (
              <div className="info-tile">
                <p className="muted text-sm">
                  This produce is currently sold out. Check back later or browse other fresh
                  listings.
                </p>
              </div>
            )
          ) : isOwner ? (
            <>
              <p className="muted text-sm">
                This is your listing. You can update price, quantity, or manage incoming orders from
                your dashboard.
              </p>
              <Link to="/farmer/dashboard" className="btn btn-primary btn-block">
                Go to Farmer Dashboard
              </Link>
            </>
          ) : user?.role === 'farmer' ? (
            <p className="muted text-sm">
              You are signed in with a farmer account. Switch to a buyer account to place orders on
              listings.
            </p>
          ) : (
            <>
              <p className="muted text-sm">
                Sign in with a buyer account to order directly from{' '}
                <strong>{crop.farmer?.name || 'this farmer'}</strong>.
              </p>
              <Link to="/login" className="btn btn-primary btn-block">
                Sign In to Order
              </Link>
              <Link to="/register" className="btn btn-secondary btn-block">
                Create Buyer Account
              </Link>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
