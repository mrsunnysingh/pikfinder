import { useId } from 'react';

export function Input({
  id,
  label,
  hint,
  error,
  size = 'md',
  className = '',
  ...props
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = error ? `${fieldId}-error` : undefined;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  const sizeClass = size === 'lg' ? 'lt-input-lg' : size === 'sm' ? 'lt-input-sm' : '';

  return (
    <div className={`lt-field ${className}`.trim()}>
      {label && <label className="lt-label" htmlFor={fieldId}>{label}</label>}
      <input
        id={fieldId}
        className={`lt-input ${sizeClass}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        {...props}
      />
      {hint && <span id={hintId} className="lt-body-s">{hint}</span>}
      {error && <span id={errId} className="lt-field-error" role="alert">{error}</span>}
    </div>
  );
}

export function Select({
  id,
  label,
  error,
  size = 'md',
  className = '',
  children,
  ...props
}) {
  const autoId = useId();
  const fieldId = id || autoId;
  const errId = error ? `${fieldId}-error` : undefined;
  const sizeClass = size === 'lg' ? 'lt-input-lg' : size === 'sm' ? 'lt-input-sm' : '';

  return (
    <div className={`lt-field ${className}`.trim()}>
      {label && <label className="lt-label" htmlFor={fieldId}>{label}</label>}
      <select
        id={fieldId}
        className={`lt-select ${sizeClass}`.trim()}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={errId}
        {...props}
      >
        {children}
      </select>
      {error && <span id={errId} className="lt-field-error" role="alert">{error}</span>}
    </div>
  );
}

export function Checkbox({ id, label, className = '', ...props }) {
  const autoId = useId();
  const fieldId = id || autoId;

  return (
    <label htmlFor={fieldId} className={`lt-checkbox-row ${className}`.trim()}>
      <input id={fieldId} type="checkbox" {...props} />
      <span>{label}</span>
    </label>
  );
}
