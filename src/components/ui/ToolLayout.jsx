// 8/4 split for desktop tools, single column tool-first on mobile.
export function ToolLayout({ workspace, settings, header, footer, className = '' }) {
  return (
    <div className={`lt-container ${className}`.trim()} style={{ paddingBlock: 'var(--s-8) var(--s-16)' }}>
      {header}
      <div className="lt-split" style={{ marginTop: header ? 'var(--s-6)' : 0 }}>
        <section className="lt-col-8" aria-label="Tool workspace">
          {workspace}
        </section>
        <aside className="lt-col-4" aria-label="Tool settings">
          {settings}
        </aside>
      </div>
      {footer && <div style={{ marginTop: 'var(--s-12)' }}>{footer}</div>}
    </div>
  );
}
