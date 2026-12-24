import { useEffect, useRef, useState } from 'react';
import { X, Funnel } from '@phosphor-icons/react';
import { Button } from './Button';

export function FilterToken({ label, onRemove }) {
  return (
    <button
      type="button"
      className="lt-filter-token"
      onClick={onRemove}
      aria-label={`Remove filter ${label}`}
    >
      <span>{label}</span>
      <X size={13} weight="bold" aria-hidden="true" />
    </button>
  );
}

export function FilterBar({
  filters = [],
  values = {},
  onChange,
  onClearAll,
  resultCount,
  loading = false,
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState(values);
  const sheetRef = useRef(null);

  useEffect(() => {
    if (!sheetOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => sheetRef.current?.focus(), 20);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [sheetOpen]);

  const activeTokens = [];
  for (const f of filters) {
    const val = values[f.key];
    if (val && val !== (f.defaultValue || '')) {
      const opt = f.options.find((o) => o.value === val);
      activeTokens.push({
        key: f.key,
        label: `${f.label}: ${opt?.label || val}`,
        resetValue: f.defaultValue || '',
      });
    }
  }

  return (
    <div className="lt-filter-strip">
      <div className="lt-filter-desktop-row">
        {filters.map((f) => {
          const val = values[f.key] ?? f.defaultValue ?? '';
          const isActive = Boolean(val && val !== (f.defaultValue || ''));
          return (
            <label key={f.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span className="sr-only">{f.label}</span>
              <select
                className="lt-filter-select"
                aria-label={f.label}
                data-active={isActive ? 'true' : 'false'}
                value={val}
                onChange={(e) => onChange?.({ ...values, [f.key]: e.target.value })}
              >
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
          );
        })}
      </div>

      <div className="lt-mobile-filter-trigger">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setDraft(values);
            setSheetOpen(true);
          }}
          aria-expanded={sheetOpen}
        >
          <Funnel size={15} aria-hidden="true" />
          Filters{activeTokens.length > 0 ? ` (${activeTokens.length})` : ''}
        </Button>
      </div>

      {activeTokens.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
          {activeTokens.map((tok) => (
            <FilterToken
              key={tok.key}
              label={tok.label}
              onRemove={() => onChange?.({ ...values, [tok.key]: tok.resetValue })}
            />
          ))}
          <button
            type="button"
            className="lt-btn lt-btn-tertiary lt-btn-sm"
            onClick={onClearAll}
          >
            Clear all
          </button>
        </div>
      )}

      {sheetOpen && (
        <div className="lt-bottom-sheet-backdrop" onClick={() => setSheetOpen(false)}>
          <div
            ref={sheetRef}
            className="lt-bottom-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Filter results"
            tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <h2 className="lt-h3">Filter results</h2>
              <button
                type="button"
                className="lt-icon-btn"
                aria-label="Close filters"
                onClick={() => setSheetOpen(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {filters.map((f) => (
                <div key={f.key} className="lt-field">
                  <label className="lt-label" htmlFor={`mob-filter-${f.key}`}>{f.label}</label>
                  <select
                    id={`mob-filter-${f.key}`}
                    className="lt-select"
                    value={draft[f.key] ?? f.defaultValue ?? ''}
                    onChange={(e) => setDraft((prev) => ({ ...prev, [f.key]: e.target.value }))}
                  >
                    {f.options.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20, paddingTop: 14, borderTop: '1px solid var(--rule)' }}>
              <Button
                variant="secondary"
                size="md"
                style={{ flex: 1 }}
                onClick={() => {
                  onClearAll?.();
                  setSheetOpen(false);
                }}
              >
                Reset
              </Button>
              <Button
                variant="primary"
                size="md"
                style={{ flex: 2 }}
                onClick={() => {
                  onChange?.(draft);
                  setSheetOpen(false);
                }}
              >
                {loading
                  ? 'Apply filters'
                  : `Apply (${typeof resultCount === 'number' ? resultCount : 0} results)`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
