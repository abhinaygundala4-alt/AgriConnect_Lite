import { useState } from 'react';
import { X, Save } from 'lucide-react';
import { api, getApiErrorMessage } from '../api/client.js';
import { CROP_CATEGORIES, toDateInputValue } from '../utils/format.js';

export function CropFormModal({ initialCrop, defaultLocation = '', onClose, onSaved }) {
  const isEditing = Boolean(initialCrop);

  const [form, setForm] = useState({
    title: initialCrop?.title || '',
    category: initialCrop?.category || 'vegetable',
    pricePerKg: initialCrop?.pricePerKg ?? '',
    availableQtyKg: initialCrop?.availableQtyKg ?? '',
    harvestDate: toDateInputValue(initialCrop?.harvestDate),
    location: initialCrop?.location || defaultLocation,
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const payload = {
      title: form.title.trim(),
      category: form.category,
      pricePerKg: Number(form.pricePerKg),
      availableQtyKg: Number(form.availableQtyKg),
      harvestDate: form.harvestDate,
      location: form.location.trim(),
    };

    if (payload.title.length < 2) {
      setError('Crop title must be at least 2 characters.');
      return;
    }
    if (Number.isNaN(payload.pricePerKg) || payload.pricePerKg <= 0) {
      setError('Price per kg must be greater than 0.');
      return;
    }
    if (Number.isNaN(payload.availableQtyKg) || payload.availableQtyKg < 0) {
      setError('Available quantity cannot be negative.');
      return;
    }

    setSubmitting(true);
    try {
      const res = isEditing
        ? await api.patch(`/crops/${initialCrop._id}`, payload)
        : await api.post('/crops', payload);
      onSaved(res.data.data, isEditing);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save crop listing.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 id="crop-modal-title" style={{ fontSize: '1.2rem' }}>
              {isEditing ? 'Edit Crop Listing' : 'Add New Crop Listing'}
            </h2>
            <p className="muted text-sm" style={{ marginTop: '0.2rem' }}>
              {isEditing
                ? 'Update pricing, stock, or harvest details.'
                : 'Publish fresh produce directly to buyers.'}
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

            <div className="field">
              <label htmlFor="crop-title">Crop Title</label>
              <input
                id="crop-title"
                type="text"
                className="input"
                placeholder="e.g., Organic Nashik Red Onions"
                value={form.title}
                onChange={updateField('title')}
                required
                autoFocus
              />
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="crop-category">Category</label>
                <select
                  id="crop-category"
                  className="select"
                  value={form.category}
                  onChange={updateField('category')}
                  required
                >
                  {CROP_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="crop-harvest">Harvest Date</label>
                <input
                  id="crop-harvest"
                  type="date"
                  min="2000-01-01"
                  max={new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)}
                  className="input"
                  value={form.harvestDate}
                  onChange={updateField('harvestDate')}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label htmlFor="crop-price">Price per kg (₹)</label>
                <input
                  id="crop-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input"
                  placeholder="e.g., 45"
                  value={form.pricePerKg}
                  onChange={updateField('pricePerKg')}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="crop-qty">Available Quantity (kg)</label>
                <input
                  id="crop-qty"
                  type="number"
                  step="0.01"
                  min="0"
                  className="input"
                  placeholder="e.g., 250"
                  value={form.availableQtyKg}
                  onChange={updateField('availableQtyKg')}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="crop-location">Farm / Pickup Location</label>
              <input
                id="crop-location"
                type="text"
                className="input"
                placeholder="e.g., Nashik, Maharashtra"
                value={form.location}
                onChange={updateField('location')}
                required
              />
            </div>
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
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Save size={16} />
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
