import { Link } from 'react-router-dom';
import { Archive, ArchiveRestore, RotateCcw, Trash2, Trash } from 'lucide-react';
import Badge from './ui/Badge';
import { typeMeta } from '../constants/itemTypes';
import { timeAgo } from '../utils/date';

const PRIORITY_TONE = { high: 'danger', medium: 'neutral', low: 'neutral' };

function RowAction({ icon: Icon, label, onClick, disabled, danger }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`grid h-9 w-9 place-items-center rounded-lg transition-colors disabled:opacity-50 ${danger ? 'text-muted hover:bg-danger-soft hover:text-danger' : 'text-muted hover:bg-black/[0.05] hover:text-ink'}`}>
      <Icon aria-hidden size={17} />
    </button>
  );
}

// mode: "library" | "archive" | "trash" decides which quick actions appear.
export default function ItemRow({ item, mode = 'library', busy, onAction }) {
  const { icon: Icon, label } = typeMeta(item.type);
  const snippet = item.description || item.personalContext;
  return (
    <li className="flex items-start gap-3 py-4">
      <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-dark"><Icon aria-hidden size={18} /><span className="sr-only">{label}</span></span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-bold">
          <Link to={`/app/items/${item._id}`} className="hover:text-accent-dark hover:underline">{item.title}</Link>
        </h3>
        {snippet && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{snippet}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {item.category && <Badge tone="accent">{item.category.name}</Badge>}
          {item.priority === 'high' && <Badge tone={PRIORITY_TONE.high}>High priority</Badge>}
          {item.tags.slice(0, 4).map((t) => <Link key={t} to={`/app/library?tags=${encodeURIComponent(t)}`}><Badge>#{t}</Badge></Link>)}
          {item.tags.length > 4 && <span className="text-xs text-muted">+{item.tags.length - 4}</span>}
          <span className="text-xs text-muted">{mode === 'trash' && item.deletedAt ? `Deleted ${timeAgo(item.deletedAt)}` : mode === 'archive' && item.archivedAt ? `Archived ${timeAgo(item.archivedAt)}` : `Saved ${timeAgo(item.createdAt)}`}</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center">
        {mode === 'library' && <>
          <RowAction icon={Archive} label={`Archive “${item.title}”`} disabled={busy} onClick={() => onAction('archive', item)} />
          <RowAction icon={Trash2} label={`Move “${item.title}” to recycle bin`} disabled={busy} danger onClick={() => onAction('delete', item)} />
        </>}
        {mode === 'archive' && <>
          <RowAction icon={ArchiveRestore} label={`Restore “${item.title}”`} disabled={busy} onClick={() => onAction('restore', item)} />
          <RowAction icon={Trash2} label={`Move “${item.title}” to recycle bin`} disabled={busy} danger onClick={() => onAction('delete', item)} />
        </>}
        {mode === 'trash' && <>
          <RowAction icon={RotateCcw} label={`Restore “${item.title}”`} disabled={busy} onClick={() => onAction('restore', item)} />
          <RowAction icon={Trash} label={`Delete “${item.title}” permanently`} disabled={busy} danger onClick={() => onAction('purge', item)} />
        </>}
      </div>
    </li>
  );
}
