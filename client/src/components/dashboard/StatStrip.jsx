import Skeleton from '../ui/Skeleton';

// One bordered strip with dividers reads calmer than four separate cards.
export default function StatStrip({ stats, loading }) {
  const items = stats && [
    { label: 'Saved items', value: stats.totalItems, note: `${stats.savedThisWeek} added this week` },
    { label: 'Reviewed', value: stats.reviewedItems, note: `${stats.reviewCompletionRate}% of your library` },
    { label: 'Waiting for review', value: stats.dueForReview, note: stats.dueForReview ? 'Ready when you are' : 'All caught up' },
    { label: 'Archived', value: stats.archivedItems, note: 'Out of the way, not lost' },
  ];
  return (
    <section aria-label="Library statistics" className="card grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x">
      {(items || Array.from({ length: 4 })).map((s, i) => (
        <div key={s?.label || i} className={`p-5 ${i > 1 ? 'border-t border-line lg:border-t-0' : ''} ${i % 2 === 1 ? 'border-l border-line lg:border-l-0' : ''}`}>
          {loading || !s ? (
            <><Skeleton className="h-4 w-24" /><Skeleton className="mt-3 h-8 w-12" /><Skeleton className="mt-2 h-3 w-28" /></>
          ) : (
            <>
              <p className="text-sm font-semibold text-muted">{s.label}</p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums">{s.value}</p>
              <p className="mt-1 text-xs text-muted">{s.note}</p>
            </>
          )}
        </div>
      ))}
    </section>
  );
}
