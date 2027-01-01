export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="state-box">
      {icon && <div className="state-icon">{icon}</div>}
      <h3 style={{ fontSize: '1.08rem' }}>{title}</h3>
      {description && (
        <p className="muted text-sm" style={{ maxWidth: '420px' }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: '0.4rem' }}>{action}</div>}
    </div>
  );
}
