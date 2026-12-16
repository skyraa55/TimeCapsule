import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Pencil, Plus, Tags, Trash2, X, FolderOpen } from 'lucide-react';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { categoriesApi, tagsApi } from '../services/endpoints';
import { useToast } from '../context/ToastContext';
import useFetch from '../hooks/useFetch';
import { normalizeTag } from '../utils/format';

function IconBtn({ icon: Icon, label, onClick, danger, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`grid h-8 w-8 place-items-center rounded-lg text-muted transition-colors disabled:opacity-50 ${danger ? 'hover:bg-danger-soft hover:text-danger' : 'hover:bg-black/[0.05] hover:text-ink'}`}>
      <Icon aria-hidden size={16} />
    </button>
  );
}

function CategoriesSection() {
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => categoriesApi.list(), []);
  const [adding, setAdding] = useState({ name: '', color: '#8174D9' });
  const [addError, setAddError] = useState('');
  const [editing, setEditing] = useState(null); // { id, name, color }
  const [editError, setEditError] = useState('');
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const create = async (e) => {
    e.preventDefault();
    if (!adding.name.trim()) { setAddError('Enter a category name'); return; }
    setBusy(true);
    try { await categoriesApi.create({ name: adding.name.trim(), color: adding.color }); setAdding({ ...adding, name: '' }); setAddError(''); toast.success('Category added'); reload(); }
    catch (err) { setAddError(err.message); } finally { setBusy(false); }
  };
  const saveEdit = async () => {
    if (!editing.name.trim()) { setEditError('Name can’t be empty'); return; }
    setBusy(true);
    try { await categoriesApi.update(editing.id, { name: editing.name.trim(), color: editing.color }); setEditing(null); setEditError(''); toast.success('Category updated'); reload(); }
    catch (err) { setEditError(err.message); } finally { setBusy(false); }
  };
  const confirmDelete = async () => {
    setBusy(true);
    try { await categoriesApi.remove(del._id); toast.success('Category deleted'); setDel(null); reload(); }
    catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const items = data?.data || [];
  return (
    <section aria-labelledby="cat-title" className="card p-5 sm:p-6">
      <h2 id="cat-title" className="text-lg font-bold">Categories</h2>
      <p className="mt-1 text-sm text-muted">Broad buckets for your library. Each item can have one.</p>

      <form onSubmit={create} noValidate className="mt-4 flex flex-wrap items-start gap-2">
        <Field label="New category name" value={adding.name} onChange={(e) => { setAdding({ ...adding, name: e.target.value }); setAddError(''); }} error={addError} maxLength={40} className="min-w-[12rem] flex-1" placeholder="e.g. Finance" />
        <label className="text-sm font-semibold"><span className="mb-1.5 block">Colour</span>
          <input type="color" value={adding.color} onChange={(e) => setAdding({ ...adding, color: e.target.value })} className="h-[42px] w-14 cursor-pointer rounded-xl border border-line bg-surface p-1" />
        </label>
        <Button type="submit" icon={Plus} loading={busy && !editing} className="mt-[26px]">Add</Button>
      </form>

      <div className="mt-5">
        {loading && !data ? <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          : error ? <ErrorState message={error.message} onRetry={reload} />
          : items.length === 0 ? <EmptyState icon={FolderOpen} title="No categories yet">Add one above to start grouping your items.</EmptyState>
          : (
            <ul className="divide-y divide-line">
              {items.map((c) => (
                <li key={c._id} className="flex flex-wrap items-center gap-3 py-3">
                  {editing?.id === c._id ? (
                    <>
                      <input type="color" aria-label={`Colour for ${c.name}`} value={editing.color} onChange={(e) => setEditing({ ...editing, color: e.target.value })} className="h-9 w-11 cursor-pointer rounded-lg border border-line p-1" />
                      <div className="min-w-[10rem] flex-1">
                        <input aria-label={`New name for ${c.name}`} aria-invalid={editError ? 'true' : undefined} value={editing.name} onChange={(e) => { setEditing({ ...editing, name: e.target.value }); setEditError(''); }} maxLength={40} className="field-input !py-2" autoFocus />
                        {editError && <p role="alert" className="mt-1 text-sm text-danger">{editError}</p>}
                      </div>
                      <IconBtn icon={Check} label="Save" onClick={saveEdit} disabled={busy} />
                      <IconBtn icon={X} label="Cancel" onClick={() => { setEditing(null); setEditError(''); }} />
                    </>
                  ) : (
                    <>
                      <span aria-hidden className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                      <Link to={`/app/library?category=${c._id}`} className="min-w-0 flex-1 truncate font-semibold hover:text-accent-dark hover:underline">{c.name}</Link>
                      <span className="text-sm text-muted">{c.itemCount} {c.itemCount === 1 ? 'item' : 'items'}</span>
                      <IconBtn icon={Pencil} label={`Rename ${c.name}`} onClick={() => setEditing({ id: c._id, name: c.name, color: c.color })} />
                      <IconBtn icon={Trash2} label={`Delete ${c.name}`} danger onClick={() => setDel(c)} />
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
      </div>

      <ConfirmDialog open={Boolean(del)} title="Delete category?" danger confirmLabel="Delete category" loading={busy} onConfirm={confirmDelete} onCancel={() => setDel(null)}>
        “{del?.name}” will be deleted. Its {del?.itemCount || 0} {del?.itemCount === 1 ? 'item stays' : 'items stay'} in your library, just uncategorised.
      </ConfirmDialog>
    </section>
  );
}

function TagsSection() {
  const toast = useToast();
  const { data, error, loading, reload } = useFetch(() => tagsApi.list(), []);
  const [editing, setEditing] = useState(null); // { id, name }
  const [editError, setEditError] = useState('');
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);

  const saveEdit = async () => {
    const name = normalizeTag(editing.name);
    if (!name) { setEditError('Tag can’t be empty'); return; }
    setBusy(true);
    try {
      const res = await tagsApi.rename(editing.id, name);
      toast.success(res.data.merged ? `Merged into #${res.data.tag.name}` : 'Tag renamed');
      setEditing(null); setEditError(''); reload();
    } catch (err) { setEditError(err.errors?.[0]?.message || err.message); } finally { setBusy(false); }
  };
  const confirmDelete = async () => {
    setBusy(true);
    try { await tagsApi.remove(del._id); toast.success('Tag deleted'); setDel(null); reload(); }
    catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };

  const tags = data?.data || [];
  return (
    <section aria-labelledby="tag-title" className="card p-5 sm:p-6">
      <h2 id="tag-title" className="text-lg font-bold">Tags</h2>
      <p className="mt-1 text-sm text-muted">Tags are created as you add them to items. Rename one to a name you already use to merge them.</p>
      <div className="mt-5">
        {loading && !data ? <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-12" />)}</div>
          : error ? <ErrorState message={error.message} onRetry={reload} />
          : tags.length === 0 ? <EmptyState icon={Tags} title="No tags yet">Add tags when you capture or edit an item and they’ll appear here.</EmptyState>
          : (
            <ul className="divide-y divide-line">
              {tags.map((t) => (
                <li key={t._id} className="flex flex-wrap items-center gap-3 py-3">
                  {editing?.id === t._id ? (
                    <>
                      <div className="min-w-[10rem] flex-1">
                        <input aria-label={`New name for ${t.name}`} aria-invalid={editError ? 'true' : undefined} value={editing.name} onChange={(e) => { setEditing({ ...editing, name: e.target.value }); setEditError(''); }} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), saveEdit())} maxLength={31} className="field-input !py-2" autoFocus />
                        {editError && <p role="alert" className="mt-1 text-sm text-danger">{editError}</p>}
                      </div>
                      <IconBtn icon={Check} label="Save" onClick={saveEdit} disabled={busy} />
                      <IconBtn icon={X} label="Cancel" onClick={() => { setEditing(null); setEditError(''); }} />
                    </>
                  ) : (
                    <>
                      <Link to={`/app/library?tags=${encodeURIComponent(t.name)}`} className="min-w-0 flex-1 truncate font-semibold hover:text-accent-dark hover:underline">#{t.name}</Link>
                      <span className="text-sm text-muted">{t.itemCount} {t.itemCount === 1 ? 'item' : 'items'}</span>
                      <IconBtn icon={Pencil} label={`Rename ${t.name}`} onClick={() => setEditing({ id: t._id, name: t.name })} />
                      <IconBtn icon={Trash2} label={`Delete ${t.name}`} danger onClick={() => setDel(t)} />
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
      </div>
      <ConfirmDialog open={Boolean(del)} title="Delete tag?" danger confirmLabel="Delete tag" loading={busy} onConfirm={confirmDelete} onCancel={() => setDel(null)}>
        #{del?.name} will be removed from all {del?.itemCount || 0} of its items. The items themselves are not affected.
      </ConfirmDialog>
    </section>
  );
}

export default function Organize() {
  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold sm:text-3xl">Categories &amp; tags</h1>
      <CategoriesSection />
      <TagsSection />
    </div>
  );
}
