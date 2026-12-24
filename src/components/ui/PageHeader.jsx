export function PageHeader({
  variant = 'editorial',
  kicker,
  title,
  subtitle,
  actions,
  className = '',
}) {
  if (variant === 'workspace') {
    return (
      <header
        className={className}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          paddingBottom: 16,
          borderBottom: '1px solid var(--rule)',
          marginBottom: 24,
        }}
      >
        <div>
          {kicker && <p className="lt-meta" style={{ margin: '0 0 4px' }}>{kicker}</p>}
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: 'var(--ink)' }}>{title}</h1>
          {subtitle && <p className="lt-body-s" style={{ margin: '4px 0 0' }}>{subtitle}</p>}
        </div>
        {actions && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>{actions}</div>}
      </header>
    );
  }

  return (
    <header className={`lt-page-header ${className}`.trim()}>
      <div className="lt-container">
        {kicker && <p className="lt-meta lt-page-header-meta">{kicker}</p>}
        <h1 className="lt-h1">{title}</h1>
        {subtitle && <p className="lt-body" style={{ marginTop: 12, marginBottom: 0 }}>{subtitle}</p>}
        {actions && <div style={{ marginTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>{actions}</div>}
      </div>
    </header>
  );
}
