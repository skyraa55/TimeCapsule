export default function Skeleton({ className = '' }) {
  return <div aria-hidden className={`animate-pulse rounded-lg bg-ink/[0.07] ${className}`} />;
}
