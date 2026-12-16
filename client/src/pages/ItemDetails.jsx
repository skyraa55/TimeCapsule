import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArchiveRestore, ArrowLeft, ExternalLink, FileText, Paperclip, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import ErrorState from '../components/ui/ErrorState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import SafeHtml from '../components/SafeHtml';
import { typeMeta } from '../constants/itemTypes';
import { itemsApi } from '../services/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import { formatDate } from '../utils/date';
import { formatBytes } from '../utils/format';

const WHEN = { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' };

export default function ItemDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const tz = user.preferences?.timezone || 'UTC';
  const { data, error, loading, reload } = useFetch(() => itemsApi.get(id), [id]);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'delete' | 'purge'

  if (loading && !data) return <div className="space-y-4"><Skeleton className="h-8 w-2/3" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-64" /></div>;
  if (error) {
    return (
      <div className="card"><ErrorState message={error.status === 404 ? 'This item doesn’t exist, or it isn’t yours.' : error.message} onRetry={error.status === 404 ? undefined : reload} />
        <p className="pb-6 text-center"><Link to="/app/library" className="text-sm font-semibold text-accent-dark hover:underline">Back to library</Link></p></div>
    );
  }

  const item = data.data;
  const { icon: Icon, label } = typeMeta(item.type);
  const trashed = item.status === 'deleted';
  const archived = item.status === 'archived';

  const run = async (fn, okMsg, after) => {
    setBusy(true);
    try { await fn(); toast.success(okMsg); after ? after() : reload(); }
    catch (e) { toast.error(e.message); } finally { setBusy(false); setConfirm(null); }
  };

  return (
    <article className="mx-auto max-w-3xl">
      <Link to={trashed ? '/app/trash' : archived ? '/app/archive' : '/app/library'} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft aria-hidden size={16} />Back
      </Link>

      {(trashed || archived) && (
        <div role="status" className={`mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3 text-sm ${trashed ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning'}`}>
          <span className="font-bold">{trashed ? 'In recycle bin' : 'Archived'}</span>
          <span>{trashed ? 'Restore it to edit, or delete it permanently.' : 'Restore it to bring it back to your library.'}</span>
        </div>
      )}

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge icon={Icon}>{label}</Badge>
          {item.category && <Badge tone="accent">{item.category.name}</Badge>}
          <Badge tone={item.priority === 'high' ? 'danger' : 'neutral'}>{item.priority[0].toUpperCase() + item.priority.slice(1)} priority</Badge>
        </div>
        <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">{item.title}</h1>
        <p className="mt-2 text-sm text-muted">Saved {formatDate(item.createdAt, tz, WHEN)}{item.updatedAt !== item.createdAt && ` · Edited ${formatDate(item.updatedAt, tz, WHEN)}`}</p>
      </header>

      <div className="mt-5 flex flex-wrap gap-2">
        {!trashed && <Button as={Link} to={`/app/items/${item._id}/edit`} icon={Pencil}>Edit</Button>}
        {item.status === 'active' && <Button variant="secondary" icon={Archive} disabled={busy} onClick={() => run(() => itemsApi.archive(item._id), 'Moved to archive')}>Archive</Button>}
        {(archived || trashed) && <Button variant="secondary" icon={trashed ? RotateCcw : ArchiveRestore} disabled={busy} onClick={() => run(() => itemsApi.restore(item._id), 'Restored to your library')}>Restore</Button>}
        {!trashed && <Button variant="ghost" icon={Trash2} disabled={busy} onClick={() => run(() => itemsApi.remove(item._id), 'Moved to recycle bin', () => navigate('/app/library'))}>Move to recycle bin</Button>}
        {trashed && <Button variant="danger" icon={Trash2} disabled={busy} onClick={() => setConfirm('purge')}>Delete permanently</Button>}
      </div>

      <div className="mt-6 space-y-5">
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="card flex items-center gap-3 p-4 text-sm font-semibold text-accent-dark hover:bg-canvas">
            <ExternalLink aria-hidden size={18} /><span className="truncate">{item.url}</span>
          </a>
        )}
        {item.description && <p className="text-lg text-muted">{item.description}</p>}
        {item.content ? <div className="card p-5 sm:p-6"><SafeHtml html={item.content} /></div> : !item.description && !item.url && <p className="text-sm text-muted">No notes on this item yet.</p>}

        {item.personalContext && (
          <section className="rounded-xl border border-line bg-surface p-4">
            <h2 className="text-sm font-bold">Why you saved it</h2>
            <p className="mt-1 text-sm text-muted">{item.personalContext}</p>
          </section>
        )}

        {item.tags.length > 0 && (
          <section aria-label="Tags" className="flex flex-wrap gap-1.5">
            {item.tags.map((t) => <Link key={t} to={`/app/library?tags=${encodeURIComponent(t)}`}><Badge tone="accent">#{t}</Badge></Link>)}
          </section>
        )}

        {item.attachments.length > 0 && (
          <section aria-labelledby="att-title" className="card p-5">
            <h2 id="att-title" className="flex items-center gap-2 font-bold"><Paperclip aria-hidden size={16} />Attachments</h2>
            <ul className="mt-3 divide-y divide-line">
              {item.attachments.map((a) => (
                <li key={a._id} className="flex items-center gap-3 py-2.5 text-sm">
                  <FileText aria-hidden size={16} className="shrink-0 text-muted" />
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-semibold text-accent-dark hover:underline">{a.name}</a>
                  <span className="shrink-0 text-muted">{formatBytes(a.size)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <ConfirmDialog open={confirm === 'purge'} title="Delete permanently?" danger confirmLabel="Delete permanently" loading={busy} onCancel={() => setConfirm(null)}
        onConfirm={() => run(() => itemsApi.remove(item._id, true), 'Deleted permanently', () => navigate('/app/trash'))}>
        “{item.title}” and its attachments will be permanently removed. This can’t be undone.
      </ConfirmDialog>
    </article>
  );
}
