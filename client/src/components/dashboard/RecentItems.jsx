import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { typeMeta } from '../../constants/itemTypes';
import { timeAgo } from '../../utils/date';
import { useCapture } from '../CaptureContext';

export default function RecentItems({ items, loading, error, onReload }) {
  const { openCapture } = useCapture();
  return (
    <section aria-labelledby="recent-title" className="card p-5 sm:p-6">
      <div className="flex items-center justify-between"><div className="flex items-center justify-between"><h2 id="recent-title" className="text-lg font-bold">Recently captured</h2><Link to="/app/library" className="text-sm font-semibold text-accent-dark hover:underline">View all</Link></div><Link to="/app/library" className="text-sm font-semibold text-accent-dark hover:underline">View all</Link></div>
      <div className="mt-3">
        {loading ? (
          <div className="space-y-3">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : error ? (
          <ErrorState message={error.message} onRetry={onReload} />
        ) : items.length === 0 ? (
          <EmptyState icon={Inbox} title="Your library is empty" action={<Button onClick={openCapture}>Capture your first item</Button>}>
            Anything you save shows up here.
          </EmptyState>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((item) => {
              const { icon: Icon, label } = typeMeta(item.type);
              return (
                <li key={item._id} className="flex items-center gap-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-dark" title={label}><Icon aria-hidden size={16} /><span className="sr-only">{label}</span></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold"><Link to={`/app/items/${item._id}`} className="hover:text-accent-dark hover:underline">{item.title}</Link></p>
                    <p className="text-xs text-muted">{timeAgo(item.createdAt)}</p>
                  </div>
                  {item.category && <Badge tone="accent" className="hidden sm:inline-flex">{item.category.name}</Badge>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
