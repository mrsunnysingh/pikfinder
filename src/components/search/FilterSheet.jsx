import { useEffect, useId, useRef, useState } from 'react';
import { X } from '@phosphor-icons/react';

const FOCUSABLE = 'button:not([disabled]), select:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

// Filter sheet: bottom on mobile, right panel on desktop. Edits a draft; Apply commits it.
export default function FilterSheet({ open, filters, values, onApply, onClose, returnFocusRef }) {
  const [draft, setDraft] = useState(values);
  const panelRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (open) setDraft(values);
  }, [open, values]);

  useEffect(() => {
    if (!open) return undefined;
    const trigger = returnFocusRef?.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => panelRef.current?.querySelector(FOCUSABLE)?.focus(), 30);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const nodes = [...panelRef.current.querySelectorAll(FOCUSABLE)];
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      trigger?.focus?.();
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  const defaults = Object.fromEntries(filters.map((f) => [f.key, f.defaultValue]));
  const changedCount = filters.filter((f) => (draft[f.key] ?? f.defaultValue) !== f.defaultValue).length;

  return (
    <div className="sx-sheet-layer">
      <div className="sx-sheet-overlay" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} className="sx-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="sx-sheet-head">
          <h2 id={titleId} className="sx-sheet-title">Filters</h2>
          <button type="button" className="sx-icon-btn" onClick={onClose} aria-label="Close filters">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sx-sheet-body">
          {filters.map((f) => (
            <fieldset key={f.key} className="sx-sheet-group">
              <legend className="sx-sheet-legend">{f.label}</legend>
              <div className="sx-option-row" role="radiogroup" aria-label={f.label}>
                {f.options.map((opt) => {
                  const selected = (draft[f.key] ?? f.defaultValue) === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className="sx-option"
                      onClick={() => setDraft((d) => ({ ...d, [f.key]: opt.value }))}
                    >
                      {opt.short || opt.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>

        <div className="sx-sheet-foot">
          <button type="button" className="sx-btn sx-btn-quiet" onClick={() => setDraft(defaults)} disabled={changedCount === 0}>
            Reset
          </button>
          <button
            type="button"
            className="sx-btn sx-btn-primary"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            Apply{changedCount > 0 ? ` (${changedCount})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}
