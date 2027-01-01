import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Truck,
  Sprout,
  Inbox,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatINR, formatQty } from '../utils/format.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { CropFormModal } from '../components/CropFormModal.jsx';
import { ConfirmModal } from '../components/ConfirmModal.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function FarmerDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('listings');
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState(null);
  const [deletingCrop, setDeletingCrop] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(null);
  const [updatingOrderId, setUpdatingOrderId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listingsRes, ordersRes] = await Promise.all([
        api.get('/crops/my-listings'),
        api.get('/orders/incoming'),
      ]);
      setListings(listingsRes.data.data || []);
      setOrders(ordersRes.data.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your farmer dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const activeListings = listings.filter((c) => c.status === 'available').length;
    const pendingOrders = orders.filter((o) => o.status === 'pending').length;
    const fulfilledRevenue = orders
      .filter((o) => o.status === 'delivered')
      .reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
    const totalStockKg = listings.reduce((sum, c) => sum + Number(c.availableQtyKg || 0), 0);
    return { activeListings, pendingOrders, fulfilledRevenue, totalStockKg };
  }, [listings, orders]);

  const handleOpenCreate = () => {
    setEditingCrop(null);
    setCropModalOpen(true);
  };

  const handleOpenEdit = (crop) => {
    setEditingCrop(crop);
    setCropModalOpen(true);
  };

  const handleCropSaved = (_savedCrop, isEditing) => {
    setCropModalOpen(false);
    setEditingCrop(null);
    showToast(isEditing ? 'Crop listing updated.' : 'New crop listing published!');
    loadDashboard();
  };

  const handleConfirmDelete = async () => {
    if (!deletingCrop) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/crops/${deletingCrop._id}`);
      showToast('Crop listing deleted. Past order history remains intact.');
      setDeletingCrop(null);
      loadDashboard();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete this listing.'), 'error');
      setDeletingCrop(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    setUpdatingOrderId(orderId);
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      const msg =
        status === 'rejected'
          ? 'Order rejected and stock restored automatically.'
          : status === 'cancelled'
          ? 'Order cancelled and stock restored automatically.'
          : `Order marked as ${status}.`;
      showToast(msg);
      setCancellingOrder(null);
      loadDashboard();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update order status.'), 'error');
      setCancellingOrder(null);
      loadDashboard();
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Farmer Dashboard</h1>
          <p className="muted text-sm">
            Welcome, <strong>{user?.name}</strong> ({user?.location}). Manage your harvest listings
            and incoming buyer orders.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={17} /> Add Crop Listing
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Listings</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {stats.activeListings}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Orders</div>
          <div className="stat-value" style={{ color: 'var(--amber)' }}>
            {stats.pendingOrders}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Stock Listed</div>
          <div className="stat-value">{formatQty(stats.totalStockKg)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Delivered Revenue</div>
          <div className="stat-value">{formatINR(stats.fulfilledRevenue)}</div>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="Farmer dashboard sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'listings'}
          className={`tab-btn ${activeTab === 'listings' ? 'active' : ''}`}
          onClick={() => setActiveTab('listings')}
        >
          <Sprout size={15} /> My Listings
          <span className="tab-count">{listings.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          className={`tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <Inbox size={15} /> Incoming Orders
          <span className="tab-count">{orders.length}</span>
        </button>
      </div>

      {loading ? (
        <div className="state-box">
          <div className="spinner" aria-label="Loading dashboard" />
          <p className="muted text-sm">Loading your farm records...</p>
        </div>
      ) : error ? (
        <EmptyState
          title="Could not load dashboard"
          description={error}
          action={
            <button type="button" className="btn btn-primary btn-sm" onClick={loadDashboard}>
              Retry
            </button>
          }
        />
      ) : activeTab === 'listings' ? (
        listings.length === 0 ? (
          <EmptyState
            icon={<Sprout size={22} />}
            title="No crop listings yet"
            description="Add your first harvest listing so buyers can discover and order directly from you."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenCreate}>
                <Plus size={15} /> Add Crop Listing
              </button>
            }
          />
        ) : (
          <div className="table-card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Crop</th>
                  <th>Category</th>
                  <th>Price / kg</th>
                  <th>Available</th>
                  <th>Harvest Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((crop) => (
                  <tr key={crop._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{crop.title}</div>
                      <div className="text-xs subtle">{crop.location}</div>
                    </td>
                    <td style={{ textTransform: 'capitalize' }}>{crop.category}</td>
                    <td style={{ fontWeight: 600 }}>{formatINR(crop.pricePerKg)}</td>
                    <td>{formatQty(crop.availableQtyKg)}</td>
                    <td>{formatDate(crop.harvestDate)}</td>
                    <td>
                      <StatusBadge status={crop.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleOpenEdit(crop)}
                        >
                          <Pencil size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => setDeletingCrop(crop)}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Inbox size={22} />}
          title="No incoming orders yet"
          description="Orders placed by buyers on your crop listings will appear here."
        />
      ) : (
        <div className="table-card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Crop</th>
                <th>Buyer</th>
                <th>Quantity</th>
                <th>Total</th>
                <th>Placed On</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const isBusy = updatingOrderId === order._id;
                const cropTitle = order.cropTitle || order.crop?.title || 'Crop listing';
                return (
                  <tr key={order._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{cropTitle}</div>
                      {!order.crop && (
                        <div className="text-xs subtle">Listing deleted after fulfillment</div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{order.buyer?.name || 'Buyer'}</div>
                      <div className="text-xs subtle">{order.buyer?.location || '—'}</div>
                    </td>
                    <td>{formatQty(order.quantityKg)}</td>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                        {formatINR(order.totalPrice)}
                      </div>
                      <div className="text-xs subtle">{formatINR(order.unitPrice)} / kg</div>
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td>
                      <div className="table-actions">
                        {order.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={isBusy}
                              onClick={() => handleOrderStatus(order._id, 'accepted')}
                            >
                              <Check size={14} /> Accept
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              disabled={isBusy}
                              onClick={() => handleOrderStatus(order._id, 'rejected')}
                            >
                              <X size={14} /> Reject
                            </button>
                          </>
                        )}
                        {order.status === 'accepted' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={isBusy}
                              onClick={() => handleOrderStatus(order._id, 'delivered')}
                            >
                              <Truck size={14} /> Mark Delivered
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              disabled={isBusy}
                              onClick={() => setCancellingOrder(order)}
                            >
                              <X size={14} /> Cancel
                            </button>
                          </>
                        )}
                        {(order.status === 'delivered' ||
                          order.status === 'rejected' ||
                          order.status === 'cancelled') && (
                          <span className="text-xs subtle">Closed</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {cropModalOpen && (
        <CropFormModal
          initialCrop={editingCrop}
          defaultLocation={user?.location || ''}
          onClose={() => {
            setCropModalOpen(false);
            setEditingCrop(null);
          }}
          onSaved={handleCropSaved}
        />
      )}

      {deletingCrop && (
        <ConfirmModal
          title="Delete Crop Listing?"
          message={`Are you sure you want to delete "${deletingCrop.title}"? Listings with pending or accepted orders cannot be deleted; completed order history will still preserve the crop name and price.`}
          confirmLabel="Delete Listing"
          busy={deleteBusy}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingCrop(null)}
        />
      )}

      {cancellingOrder && (
        <ConfirmModal
          title="Cancel Accepted Order?"
          message={`Cancel the accepted order for ${formatQty(cancellingOrder.quantityKg)} of "${
            cancellingOrder.cropTitle || cancellingOrder.crop?.title || 'this crop'
          }"? The quantity will be restored to your listing stock.`}
          confirmLabel="Cancel & Restock"
          busy={updatingOrderId === cancellingOrder._id}
          onConfirm={() => handleOrderStatus(cancellingOrder._id, 'cancelled')}
          onCancel={() => setCancellingOrder(null)}
        />
      )}
    </div>
  );
}
