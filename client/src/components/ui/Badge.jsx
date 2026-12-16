const TONES = {
  neutral: 'bg-ink/[0.06] text-muted',
  accent: 'bg-accent-soft text-accent-dark',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};
export default function Badge({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]} ${className}`}>
      {Icon && <Icon aria-hidden size={12} />}
      {children}
    </span>
  );
}
