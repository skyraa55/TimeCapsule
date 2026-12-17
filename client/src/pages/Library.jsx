import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Archive, ArrowUpDown, Inbox, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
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
  library: { status: 'active', title: 'My library', subtitle: 'Your notes, links and ideas in one place.', icon: Inbox, empty: 'Your library is empty', emptyBody: 'Capture a note, link or idea and it will show up here.' },
  archive: { status: 'archived', title: 'Archive', subtitle: 'Out of the way, but not gone.', icon: Archive, empty: 'Nothing archived', emptyBody: 'Archive items you want out of the way but not gone. You can restore them any time.' },
  trash: { status: 'deleted', title: 'Recycle bin', subtitle: 'Restore an item, or delete it permanently. Permanent deletion can’t be undone.', icon: Trash2, empty: 'The recycle bin is empty', emptyBody: 'Deleted items stay here until you delete them forever.' },
};
const FILTER_KEYS = ['q', 'type', 'category', 'priority', 'tags'];
const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'reminderAt', label: 'Reminder date' },
  { value: 'title', label: 'Title A–Z' },
];

export default function Library({ mode = 'library' }) {
  const cfg = MODES[mode];
  const ModeIcon = cfg.icon;
  const toast = useToast();
  const { openCapture, version } = useCapture();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') || '');
  const [busyId, setBusyId] = useState(null);
  const [purge, setPurge] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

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
  const removeFilter = (key) => { if (key === 'q') setSearch(''); setParam(key, ''); };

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
  const categoryOptions = (categories.data?.data || []).map((c) => ({ value: c._id, label: c.name }));

  const labelFor = (options, value) => options.find((o) => o.value === value)?.label || value;
  const chips = [
    get('q') && { key: 'q', label: `“${get('q')}”` },
    get('type') && { key: 'type', label: labelFor(ITEM_TYPES, get('type')) },
    get('category') && { key: 'category', label: categoryOptions.find((o) => o.value === get('category'))?.label || 'Category' },
    get('priority') && { key: 'priority', label: `Priority: ${labelFor(PRIORITIES, get('priority'))}` },
    tagFilter && { key: 'tags', label: `#${tagFilter}` },
  ].filter(Boolean);
  const filterCount = chips.filter((c) => c.key !== 'q').length;

  return (
    <div className="mx-auto max-w-5xl">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent-dark">
            <ModeIcon aria-hidden size={24} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{cfg.title}</h1>
            <p className="mt-0.5 text-sm text-muted">{cfg.subtitle}</p>
          </div>
        </div>
        {mode === 'library' && <Button icon={Plus} onClick={openCapture}>Quick capture</Button>}
      </header>

      <div className="mt-6 space-y-3">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search aria-hidden size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search titles, descriptions and notes" placeholder="Search titles, descriptions and notes" className="field-input !rounded-xl !py-3 !pl-11 shadow-sm" />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            aria-controls="library-filters"
            className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${showFilters || filterCount ? 'border-accent bg-accent/10 text-accent-dark' : 'border-line text-muted hover:border-accent hover:text-accent-dark'}`}
          >
            <SlidersHorizontal aria-hidden size={17} />
            <span className="sr-only sm:not-sr-only">Filters</span>
            {filterCount > 0 && <span>({filterCount})</span>}
          </button>
        </div>

        {showFilters && (
          <div id="library-filters" className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <FilterSelect label="Type" value={get('type')} onChange={(v) => setParam('type', v)} options={ITEM_TYPES} all="All types" />
            <FilterSelect label="Category" value={get('category')} onChange={(v) => setParam('category', v)} options={categoryOptions} all="All categories" />
            <FilterSelect label="Priority" value={get('priority')} onChange={(v) => setParam('priority', v)} options={PRIORITIES} all="Any priority" />
            <FilterSelect label="Tag" value={tagFilter} onChange={(v) => setParam('tags', v)} options={tagOptions} all="Any tag" />
          </div>
        )}

        {filtered && (
          <div className="flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <button key={chip.key} type="button" onClick={() => removeFilter(chip.key)} aria-label={`Remove filter ${chip.label}`} className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-accent/10 py-1 pl-3 pr-2 text-sm font-medium text-accent-dark hover:bg-accent/20">
                <span className="truncate">{chip.label}</span>
                <X aria-hidden size={14} className="shrink-0" />
              </button>
            ))}
            <button type="button" onClick={clearFilters} className="px-1 text-sm font-semibold text-muted hover:text-accent-dark hover:underline">Clear all</button>
          </div>
        )}
      </div>

      <section aria-label="Results" className="card mt-5 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-6">
          <p className="text-sm font-semibold" role="status" aria-live="polite">
            {!meta || list.error ? 'Items' : `${meta.total} ${meta.total === 1 ? 'item' : 'items'}${filtered ? ' found' : ''}`}
          </p>
          <label className="flex items-center gap-2 text-sm text-muted">
            <ArrowUpDown aria-hidden size={15} />
            <span className="sr-only">Sort by</span>
            <select value={get('sort') || '-createdAt'} onChange={(e) => setParam('sort', e.target.value)} className="cursor-pointer rounded-lg border border-line bg-transparent px-2 py-1.5 font-semibold">
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        </div>

        <div className="px-4 sm:px-6">
          {list.loading && !list.data ? (
            <div className="space-y-4 py-5">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div>
          ) : list.error ? (
            <ErrorState message={list.error.message} onRetry={list.reload} />
          ) : items.length === 0 ? (
            filtered ? (
              <EmptyState icon={Search} title="No matches" action={<Button variant="secondary" onClick={clearFilters}>Clear search and filters</Button>}>
                Nothing fits those filters. Try a different word or remove a filter.
              </EmptyState>
            ) : (
              <EmptyState icon={cfg.icon} title={cfg.empty} action={mode === 'library' ? <Button onClick={openCapture}>Capture something</Button> : <Button as={Link} to="/app/library" variant="secondary">Go to library</Button>}>
                {cfg.emptyBody}
              </EmptyState>
            )
          ) : (
            <ul className="divide-y divide-line">
              {items.map((item) => <ItemRow key={item._id} item={item} mode={mode} busy={busyId === item._id} onAction={act} />)}
            </ul>
          )}
        </div>
      </section>

      <Pagination meta={meta} onPage={(p) => setParam('page', String(p))} />

      <ConfirmDialog open={Boolean(purge)} title="Delete permanently?" danger confirmLabel="Delete permanently" loading={Boolean(purge) && busyId === purge?._id} onConfirm={confirmPurge} onCancel={() => setPurge(null)}>
        “{purge?.title}” and its attachments will be permanently removed. This can’t be undone.
      </ConfirmDialog>
    </div>
  );
}

function FilterSelect({ label, value, onChange, options, all }) {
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