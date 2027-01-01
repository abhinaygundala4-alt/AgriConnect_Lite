import { Link } from 'react-router-dom';
import { MapPin, Calendar, Package, User as UserIcon, ShoppingCart, ArrowRight } from 'lucide-react';
import { formatDate, formatINR, formatQty } from '../utils/format.js';
import { CategoryIcon } from './CategoryIcon.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function CropCard({ crop, user, onOrder }) {
  const isAvailable = crop.status === 'available' && crop.availableQtyKg > 0;
  const farmerName = crop.farmer?.name || 'Local Farmer';
  const farmerId = crop.farmer?._id || crop.farmer;
  const isOwner = user?.role === 'farmer' && farmerId === user?.id;

  return (
    <article className="crop-card">
      <div className={`crop-card-banner cat-${crop.category}`}>
        <span className="crop-cat-tag">
          <CategoryIcon category={crop.category} size={14} />
          {crop.category}
        </span>
        <StatusBadge status={isAvailable ? 'available' : 'sold_out'} />
        <span className="crop-banner-icon" aria-hidden="true">
          <CategoryIcon category={crop.category} size={58} />
        </span>
      </div>

      <div className="crop-card-body">
        <Link to={`/crops/${crop._id}`} className="crop-title">
          {crop.title}
        </Link>

        <div className="crop-price-row">
          <div className="crop-price">
            {formatINR(crop.pricePerKg)} <span>/ kg</span>
          </div>
          <div className="crop-qty-row">
            <span className="text-sm muted" style={{ fontWeight: 600 }}>
              <Package
                size={14}
                style={{ display: 'inline', verticalAlign: '-2px', marginRight: '0.25rem' }}
              />
              {formatQty(crop.availableQtyKg)}
            </span>
            {crop.availableQtyKg > 0 && crop.availableQtyKg <= 20 && (
              <span className="badge badge-low-stock">Low stock</span>
            )}
          </div>
        </div>

        <div className="crop-meta-list">
          <div className="crop-meta-item">
            <UserIcon size={14} />
            <span>{farmerName}</span>
          </div>
          <div className="crop-meta-item">
            <MapPin size={14} />
            <span>{crop.location}</span>
          </div>
          <div className="crop-meta-item">
            <Calendar size={14} />
            <span>Harvested {formatDate(crop.harvestDate)}</span>
          </div>
        </div>
      </div>

      <div className="crop-card-footer">
        <Link to={`/crops/${crop._id}`} className="btn btn-ghost btn-sm">
          Details <ArrowRight size={14} />
        </Link>

        {user?.role === 'buyer' ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!isAvailable}
            onClick={() => onOrder(crop)}
          >
            <ShoppingCart size={14} />
            {isAvailable ? 'Place Order' : 'Sold Out'}
          </button>
        ) : isOwner ? (
          <Link to="/farmer/dashboard" className="btn btn-secondary btn-sm">
            Manage Listing
          </Link>
        ) : user?.role === 'farmer' ? (
          <span className="text-xs subtle">Farmer view</span>
        ) : (
          <Link to="/login" className="btn btn-primary btn-sm">
            {isAvailable ? 'Sign in to Order' : 'Sold Out'}
          </Link>
        )}
      </div>
    </article>
  );
}
