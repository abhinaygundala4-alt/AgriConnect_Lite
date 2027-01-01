import { useState } from 'react';
import { X, ShoppingCart } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client.js';
import { formatINR, formatQty } from '../utils/format.js';

export function OrderModal({ crop, onClose, onSuccess }) {
  const [quantityKg, setQuantityKg] = useState(
    crop.availableQtyKg >= 10 ? '10' : String(crop.availableQtyKg)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const parsedQty = Number(quantityKg);
  const isValidQty = !Number.isNaN(parsedQty) && parsedQty > 0 && parsedQty <= crop.availableQtyKg;
  const estimatedTotal = isValidQty ? Number((parsedQty * crop.pricePerKg).toFixed(2)) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!isValidQty) {
      setError(`Enter a quantity between 0.01 and ${crop.availableQtyKg} kg.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/orders', {
        cropId: crop._id,
        quantityKg: parsedQty,
      });
      onSuccess(res.data.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not place your order.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 id="order-modal-title" style={{ fontSize: '1.2rem' }}>
              Place Direct Order
            </h2>
            <p className="muted text-sm" style={{ marginTop: '0.2rem' }}>
              {crop.title} • {crop.location}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="info-tile">
              <div className="info-tile-label">Available Stock &amp; Rate</div>
              <div className="info-tile-value">
                {formatINR(crop.pricePerKg)} / kg &nbsp;•&nbsp; {formatQty(crop.availableQtyKg)} in
                stock
              </div>
            </div>

            <div className="field">
              <label htmlFor="order-qty">Quantity (kg)</label>
              <input
                id="order-qty"
                type="number"
                step="0.01"
                min="0.01"
                max={crop.availableQtyKg}
                className="input"
                value={quantityKg}
                onChange={(e) => setQuantityKg(e.target.value)}
                required
                autoFocus
              />
              <span className="text-xs subtle">
                Stock is reserved immediately when you place the order.
              </span>
            </div>

            <div className="price-breakdown">
              <div className="price-breakdown-row">
                <span>Unit Price</span>
                <span>{formatINR(crop.pricePerKg)} / kg</span>
              </div>
              <div className="price-breakdown-row">
                <span>Quantity</span>
                <span>{isValidQty ? formatQty(parsedQty) : '—'}</span>
              </div>
              <div className="price-breakdown-row total">
                <span>Estimated Total</span>
                <span>{formatINR(estimatedTotal)}</span>
              </div>
            </div>
            <p className="text-xs subtle">
              Final price is calculated server-side and snapshotted on your order. No online payment
              is required in this MVP.
            </p>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !isValidQty}
            >
              <ShoppingCart size={16} />
              {submitting ? 'Placing order...' : 'Confirm Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
