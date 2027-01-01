import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, MapPin, Calendar, Store, X } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatINR, formatQty } from '../utils/format.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';

export function BuyerOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/orders/my-orders');
      setOrders(res.data.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your orders.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleConfirmCancel = async () => {
    if (!cancellingOrder) return;
    setCancelBusy(true);
    try {
      await api.patch(`/orders/${cancellingOrder._id}/cancel`);
      showToast('Order cancelled and stock returned to the farmer.');
      setCancellingOrder(null);
      fetchOrders();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not cancel this order.'), 'error');
      setCancellingOrder(null);
      fetchOrders();
    } finally {
      setCancelBusy(false);
    }
  };

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status === 'pending' || o.status === 'accepted').length;
    const delivered = orders.filter((o) => o.status === 'delivered').length;
    const totalSpent = orders
      .filter((o) => o.status !== 'rejected' && o.status !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
    return { total: orders.length, active, delivered, totalSpent };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>My Orders</h1>
          <p className="muted text-sm">
            Track produce orders placed directly with local farmers.
          </p>
        </div>
        <Link to="/" className="btn btn-primary">
          <Store size={16} /> Browse Marketplace
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Orders</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active (Pending / Accepted)</div>
          <div className="stat-value" style={{ color: 'var(--amber)' }}>
            {stats.active}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Delivered</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {stats.delivered}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active &amp; Delivered Value</div>
          <div className="stat-value">{formatINR(stats.totalSpent)}</div>
        </div>
      </div>

      <div className="category-chips" style={{ marginBottom: '1.15rem' }}>
        {['all', 'pending', 'accepted', 'delivered', 'rejected', 'cancelled'].map((st) => (
          <button
            key={st}
            type="button"
            className={`chip ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
            style={{ textTransform: 'capitalize' }}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="state-box">
          <div className="spinner" aria-label="Loading orders" />
          <p className="muted text-sm">Loading your order history...</p>
        </div>
      ) : error ? (
        <EmptyState
          title="Could not load orders"
          description={error}
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={fetchOrders}>
              Retry
            </button>
          }
        />
      ) : visibleOrders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag size={22} />}
          title={orders.length === 0 ? 'No orders placed yet' : 'No orders match this status'}
          description={
            orders.length === 0
              ? 'Visit the marketplace to reserve fresh crops directly from farmers.'
              : 'Try switching the status filter above.'
          }
          action={
            orders.length === 0 && (
              <Link to="/" className="btn btn-primary btn-sm">
                Explore Crops
              </Link>
            )
          }
        />
      ) : (
        <div className="order-list">
          {visibleOrders.map((order) => {
            const cropTitle = order.cropTitle || order.crop?.title || 'Crop listing';
            const cropLocation =
              order.cropLocation || order.crop?.location || order.farmer?.location || '—';
            const listingRemoved = !order.crop;

            return (
              <article key={order._id} className="order-card">
                <div className="order-card-main">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <h3 style={{ fontSize: '1.04rem' }}>{cropTitle}</h3>
                    <StatusBadge status={order.status} />
                    {listingRemoved && (
                      <span className="text-xs subtle">(Listing archived by farmer)</span>
                    )}
                  </div>

                  <div className="text-sm muted">
                    <strong>{formatQty(order.quantityKg)}</strong> at{' '}
                    {formatINR(order.unitPrice)} / kg &nbsp;•&nbsp; Farmer:{' '}
                    <strong>{order.farmer?.name || 'Local Farmer'}</strong>
                  </div>

                  <div
                    className="text-xs subtle"
                    style={{ display: 'flex', flexWrap: 'wrap', gap: '0.9rem' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <MapPin size={13} /> {cropLocation}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Calendar size={13} /> Ordered {formatDate(order.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="order-card-right">
                  <div className="order-total">{formatINR(order.totalPrice)}</div>
                  {order.status === 'pending' ? (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => setCancellingOrder(order)}
                    >
                      <X size={14} /> Cancel Order
                    </button>
                  ) : (
                    <span className="text-xs subtle">
                      {order.status === 'rejected' || order.status === 'cancelled'
                        ? 'Stock returned to farmer'
                        : order.status === 'delivered'
                        ? 'Fulfilled'
                        : 'Confirmed by farmer'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {cancellingOrder && (
        <ConfirmModal
          title="Cancel Pending Order?"
          message={`Cancel your order for ${formatQty(cancellingOrder.quantityKg)} of "${
            cancellingOrder.cropTitle || cancellingOrder.crop?.title || 'this crop'
          }"? The reserved quantity will be returned to the farmer's stock.`}
          confirmLabel="Cancel Order"
          busy={cancelBusy}
          onConfirm={handleConfirmCancel}
          onCancel={() => setCancellingOrder(null)}
        />
      )}
    </div>
  );
}
