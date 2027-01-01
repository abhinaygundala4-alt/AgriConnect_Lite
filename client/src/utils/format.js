export const CROP_CATEGORIES = [
  { value: 'grain', label: 'Grain' },
  { value: 'vegetable', label: 'Vegetable' },
  { value: 'fruit', label: 'Fruit' },
  { value: 'pulse', label: 'Pulse' },
  { value: 'other', label: 'Other' },
];

export const ORDER_STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  delivered: 'Delivered',
};

export const CROP_STATUS_LABELS = {
  available: 'Available',
  sold_out: 'Sold Out',
};

export function formatINR(value) {
  const amount = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function toDateInputValue(dateString) {
  if (!dateString) {
    return new Date().toISOString().slice(0, 10);
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function formatQty(kg) {
  const num = Number(kg || 0);
  return `${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })} kg`;
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}
