import { CROP_STATUS_LABELS, ORDER_STATUS_LABELS } from '../utils/format.js';

export function StatusBadge({ status }) {
  const label = ORDER_STATUS_LABELS[status] || CROP_STATUS_LABELS[status] || status;
  return (
    <span className={`badge badge-${status}`}>
      <span className="badge-dot" aria-hidden="true" />
      {label}
    </span>
  );
}
