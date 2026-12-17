import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArchiveRestore, ArrowLeft, ArrowUpRight, FileText, Lightbulb, Link2, Paperclip, Pencil, RotateCcw, Trash2 } from 'lucide-react';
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

  if (loading && !data) return <div className="mx-auto max-w-5xl space-y-4"><Skeleton className="h-8 w-2/3" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-64" /></div>;
  if (error) {
    return (
      <div className="card mx-auto max-w-5xl"><ErrorState message={error.status === 404 ? 'This item doesn’t exist, or it isn’t yours.' : error.message} onRetry={error.status === 404 ? undefined : reload} />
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
    <article className="mx-auto max-w-5xl">
      <Link to={trashed ? '/app/trash' : archived ? '/app/archive' : '/app/library'} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft aria-hidden size={16} />Back
      </Link>

      {(trashed || archived) && (
        <div role="status" className={`mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-4 py-3 text-sm ${trashed ? 'bg-danger-soft text-danger' : 'bg-warning-soft text-warning'}`}>
          <span className="font-bold">{trashed ? 'In recycle bin' : 'Archived'}</span>
          <span>{trashed ? 'Restore it to edit, or delete it permanently.' : 'Restore it to bring it back to your library.'}</span>
        </div>
      )}

      <header className="card mt-4 p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="hidden h-14 w-14 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent-dark sm:grid"><Icon aria-hidden size={26} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge icon={Icon}>{label}</Badge>
              {item.category && <Badge tone="accent">{item.category.name}</Badge>}
              <Badge tone={item.priority === 'high' ? 'danger' : 'neutral'}>{item.priority[0].toUpperCase() + item.priority.slice(1)} priority</Badge>
            </div>
            <h1 className="mt-3 break-words text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">{item.title}</h1>
            {item.description && <p className="mt-2 text-lg text-muted">{item.description}</p>}
            <p className="mt-3 text-sm text-muted">Saved {formatDate(item.createdAt, tz, WHEN)}{item.updatedAt !== item.createdAt && `, edited ${formatDate(item.updatedAt, tz, WHEN)}`}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-5">
          {!trashed && <Button as={Link} to={`/app/items/${item._id}/edit`} icon={Pencil}>Edit</Button>}
          {item.status === 'active' && <Button variant="secondary" icon={Archive} disabled={busy} onClick={() => run(() => itemsApi.archive(item._id), 'Moved to archive')}>Archive</Button>}
          {(archived || trashed) && <Button variant="secondary" icon={trashed ? RotateCcw : ArchiveRestore} disabled={busy} onClick={() => run(() => itemsApi.restore(item._id), 'Restored to your library')}>Restore</Button>}
          {!trashed && <Button variant="ghost" icon={Trash2} disabled={busy} onClick={() => run(() => itemsApi.remove(item._id), 'Moved to recycle bin', () => navigate('/app/library'))}>Move to recycle bin</Button>}
          {trashed && <Button variant="danger" icon={Trash2} disabled={busy} onClick={() => setConfirm('purge')}>Delete permanently</Button>}
        </div>
      </header>

      <div className={`mt-5 grid items-start gap-5 ${item.tags.length || item.attachments.length || item.personalContext ? 'lg:grid-cols-[minmax(0,1fr)_19rem]' : ''}`}>
        <div className="min-w-0 space-y-5">
          {item.url && (
            <a href={item.url} target="_blank" rel="noopener noreferrer" className="card group flex items-center gap-3 p-4 text-sm font-semibold text-accent-dark hover:bg-canvas">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft"><Link2 aria-hidden size={18} /></span>
              <span className="min-w-0 flex-1 truncate">{item.url}</span>
              <ArrowUpRight aria-hidden size={18} className="shrink-0" />
            </a>
          )}
          <div className="card min-h-40 p-5 sm:p-7">
            {item.content ? <SafeHtml html={item.content} /> : <p className="text-sm text-muted">No notes on this item yet.</p>}
          </div>
        </div>

        {(item.tags.length > 0 || item.attachments.length > 0 || item.personalContext) && (
          <aside className="min-w-0 space-y-5">
            {item.personalContext && (
              <section className="card p-5">
                <h2 className="flex items-center gap-2 font-bold"><Lightbulb aria-hidden size={16} />Why you saved it</h2>
                <p className="mt-2 break-words text-sm text-muted">{item.personalContext}</p>
              </section>
            )}

            {item.tags.length > 0 && (
              <section aria-labelledby="tags-title" className="card p-5">
                <h2 id="tags-title" className="font-bold">Tags</h2>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.tags.map((t) => <Link key={t} to={`/app/library?tags=${encodeURIComponent(t)}`}><Badge tone="accent">#{t}</Badge></Link>)}
                </div>
              </section>
            )}

            {item.attachments.length > 0 && (
              <section aria-labelledby="att-title" className="card p-5">
                <h2 id="att-title" className="flex items-center gap-2 font-bold"><Paperclip aria-hidden size={16} />Attachments</h2>
                <ul className="mt-3 space-y-2">
                  {item.attachments.map((a) => (
                    <li key={a._id}>
                      <a href={a.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2 text-sm hover:border-accent hover:bg-accent-soft">
                        <FileText aria-hidden size={16} className="shrink-0 text-muted" />
                        <span className="min-w-0 flex-1 truncate font-semibold text-accent-dark">{a.name}</span>
                        <span className="shrink-0 text-muted">{formatBytes(a.size)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        )}
      </div>

      <ConfirmDialog open={confirm === 'purge'} title="Delete permanently?" danger confirmLabel="Delete permanently" loading={busy} onCancel={() => setConfirm(null)}
        onConfirm={() => run(() => itemsApi.remove(item._id, true), 'Deleted permanently', () => navigate('/app/trash'))}>
        “{item.title}” and its attachments will be permanently removed. This can’t be undone.
      </ConfirmDialog>
    </article>
  );
}