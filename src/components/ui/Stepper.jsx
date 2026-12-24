export function Stepper({ steps = [], activeStep, onSelect, label = 'Workflow steps', className = '' }) {
  return (
    <div className={`lt-stepper-bar ${className}`.trim()} role="tablist" aria-label={label}>
      {steps.map((step, idx) => {
        const isActive = step.id === activeStep;
        return (
          <button
            key={step.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`lt-step-btn ${isActive ? 'is-active' : ''}`.trim()}
            onClick={() => onSelect?.(step.id)}
          >
            <span className="lt-meta lt-tabular" style={{ color: 'inherit' }}>{String(idx + 1)}</span>
            <span>{step.label}</span>
          </button>
        );
      })}
    </div>
  );
}
