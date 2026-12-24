export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingText = 'Sending…',
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const variantClass = variant === 'destructive-solid'
    ? 'lt-btn-destructive-solid'
    : `lt-btn-${variant}`;
  const sizeClass = `lt-btn-${size}`;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`lt-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {loading && <span className="lt-spinner" aria-hidden="true" />}
      <span>{loading ? loadingText : children}</span>
    </button>
  );
}

export function IconButton({
  label,
  className = '',
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`lt-icon-btn ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
}
