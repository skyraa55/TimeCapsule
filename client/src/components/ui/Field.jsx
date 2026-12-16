import { forwardRef, useId } from 'react';

// Label + control + error/hint, wired for screen readers (aria-invalid, aria-describedby).
const Field = forwardRef(function Field({ label, error, hint, as: Comp = 'input', className = '', children, ...props }, ref) {
  const id = useId();
  const describedBy = error || hint ? `${id}-desc` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <Comp ref={ref} id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={describedBy} className="field-input" {...props}>
        {children}
      </Comp>
      {error ? (
        <p id={describedBy} role="alert" className="mt-1.5 text-sm text-danger">{error}</p>
      ) : hint ? (
        <p id={describedBy} className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
});
export default Field;
