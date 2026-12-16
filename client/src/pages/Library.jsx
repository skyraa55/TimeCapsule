import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, Inbox, Plus, Search, Trash2, X } from 'lucide-react';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Pagination from '../components/ui/Pagination';
import ItemRow from '../components/ItemRow';
import { ITEM_TYPES, PRIORITIES } from '../constants/itemTypes';
import { categoriesApi, itemsApi, tagsApi } from '../services/endpoints';
import { useCapture } from '../components/CaptureContext';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';

const MODES = {
  library: { status: 'active', title: 'My library', icon: Inbox, empty: 'Your library is empty', emptyBody: 'Capture a note, link or idea and it will show up here.' },
  archive: { status: 'archived', title: 'Archive', icon: Archive, empty: 'Nothing archived', emptyBody: 'Archive items you want out of the way but not gone. You can restore them any time.' },
  trash: { status: 'deleted', title: 'Recycle bin', icon: Trash2, empty: 'The recycle bin is empty', emptyBody: 'Deleted items stay here until you delete them forever.' },
};
const FILTER_KEYS = ['q', 'type', 'category', 'priority', 'tags'];

export default function Library({ mode = 'library' }) {
  const cfg = MODES[mode];
  const toast = useToast();
  const { openCapture, version } = useCapture();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') || '');
  const [busyId, setBusyId] = useState(null);
  const [purge, setPurge] = useState(null);

  const get = (k) => params.get(k) || '';
  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page'); // any filter change goes back to page 1
    setParams(next, { replace: true });
  };

  // Debounced search box -> URL. Also follows URL changes made elsewhere (top bar search, tag links).
  useEffect(() => {
    if (search === get('q')) return undefined;
    const t = setTimeout(() => setParam('q', search.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);
  useEffect(() => { setSearch(params.get('q') || ''); }, [params.get('q')]); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = useFetch(() => categoriesApi.list(), []);
  const tagList = useFetch(() => tagsApi.list(), []);
  const query = Object.fromEntries(params.entries());
  const list = useFetch(
    () => itemsApi.list({ ...query, status: cfg.status, page: Number(query.page) || 1, limit: 12, sort: query.sort || '-createdAt' }),
    [params.toString(), mode, version]
  );

  const items = list.data?.data || [];
  const meta = list.data?.meta;
  const filtered = FILTER_KEYS.some((k) => get(k));
  const clearFilters = () => { setSearch(''); setParams(new URLSearchParams(), { replace: true }); };

  const act = async (action, item) => {
    if (action === 'purge') { setPurge(item); return; }
    setBusyId(item._id);
    try {
      if (action === 'archive') { await itemsApi.archive(item._id); toast.success('Moved to archive'); }
      if (action === 'restore') { await itemsApi.restore(item._id); toast.success('Restored to your library'); }
      if (action === 'delete') { await itemsApi.remove(item._id); toast.success('Moved to recycle bin'); }
      list.reload();
    } catch (e) { toast.error(e.message); } finally { setBusyId(null); }
  };

  const confirmPurge = async () => {
    setBusyId(purge._id);
    try { await itemsApi.remove(purge._id, true); toast.success('Deleted permanently'); setPurge(null); list.reload(); }
    catch (e) { toast.error(e.message); } finally { setBusyId(null); }
  };

  const tagFilter = get('tags');
  // Keep the active tag selectable even if it isn't in the fetched list (e.g. arrived via a link).
  const tagNames = (tagList.data?.data || []).map((t) => t.name);
  const tagOptions = [...new Set([...(tagFilter ? [tagFilter] : []), ...tagNames])].sort().map((name) => ({ value: name, label: `#${name}` }));
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{cfg.title}</h1>
        {mode === 'library' && <Button icon={Plus} onClick={openCapture}>Quick capture</Button>}
      </div>
      {mode === 'trash' && <p className="mt-2 text-sm text-muted">Restore an item to bring it back, or delete it permanently. That can’t be undone.</p>}

      <div className="card mt-5 p-4">
        <div className="relative">
          <Search aria-hidden size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search titles, descriptions and notes" placeholder="Search titles, descriptions and notes" className="field-input !pl-10" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect label="Type" value={get('type')} onChange={(v) => setParam('type', v)} options={ITEM_TYPES} all="All types" />
          <FilterSelect label="Category" value={get('category')} onChange={(v) => setParam('category', v)} options={(categories.data?.data || []).map((c) => ({ value: c._id, label: c.name }))} all="All categories" />
          <FilterSelect label="Priority" value={get('priority')} onChange={(v) => setParam('priority', v)} options={PRIORITIES} all="Any priority" />
          <FilterSelect label="Tag" value={tagFilter} onChange={(v) => setParam('tags', v)} options={tagOptions} all="Any tag" />
          <FilterSelect label="Sort by" value={get('sort')} onChange={(v) => setParam('sort', v)} all="Newest first"
            options={[{ value: '-createdAt', label: 'Newest first' }, { value: 'createdAt', label: 'Oldest first' }, { value: 'reminderAt', label: 'Reminder date' }, { value: 'title', label: 'Title A–Z' }]} noAll />
        </div>
        {filtered && (
          <div className="mt-3">
            <button onClick={clearFilters} aria-label="Clear search and filters" className="inline-flex items-center gap-1 text-sm font-semibold text-accent-dark hover:underline"><X aria-hidden size={14} />Clear search and filters</button>
          </div>
        )}
      </div>

      <section aria-label="Results" className="card mt-5 px-4 sm:px-6">
        {list.loading && !list.data ? (
          <div className="space-y-4 py-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
        ) : list.error ? (
          <ErrorState message={list.error.message} onRetry={list.reload} />
        ) : items.length === 0 ? (
          filtered ? (
            <EmptyState icon={Search} title="No matches" action={<Button variant="secondary" onClick={clearFilters} aria-label="Clear search and filters">Clear search and filters</Button>}>
              Nothing fits those filters. Try a different word or remove a filter.
            </EmptyState>
          ) : (
            <EmptyState icon={cfg.icon} title={cfg.empty} action={mode === 'library' ? <Button onClick={openCapture}>Capture something</Button> : <Button as={Link} to="/app/library" variant="secondary">Go to library</Button>}>
              {cfg.emptyBody}
            </EmptyState>
          )
        ) : (
          <>
            <p className="pt-4 text-sm text-muted" role="status" aria-live="polite">{meta.total} {meta.total === 1 ? 'item' : 'items'}{get('q') ? ` matching “${get('q')}”` : filtered ? ' found' : ''}</p>
            <ul className="divide-y divide-line">
              {items.map((item) => <ItemRow key={item._id} item={item} mode={mode} busy={busyId === item._id} onAction={act} />)}
            </ul>
          </>
        )}
      </section>

      <Pagination meta={meta} onPage={(p) => setParam('page', String(p))} />

      <ConfirmDialog open={Boolean(purge)} title="Delete permanently?" danger confirmLabel="Delete permanently" loading={Boolean(purge) && busyId === purge?._id} onConfirm={confirmPurge} onCancel={() => setPurge(null)}>
        “{purge?.title}” and its attachments will be permanently removed. This can’t be undone.
      </ConfirmDialog>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, all, noAll }) {
  return (
    <label className="block text-sm font-semibold">
      <span className="mb-1 block text-muted">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="field-input !py-2">
        <option value="">{all}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
