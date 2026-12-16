import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Paperclip, X } from 'lucide-react';
import Field from '../components/ui/Field';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import ErrorState from '../components/ui/ErrorState';
import TagInput from '../components/TagInput';
import { ITEM_TYPES, PRIORITIES } from '../constants/itemTypes';
import { categoriesApi, itemsApi, tagsApi } from '../services/endpoints';
import { useToast } from '../context/ToastContext';
import { fieldErrorsFromApi } from '../utils/validators';
import { formatBytes } from '../utils/format';

const RichTextEditor = lazy(() => import('../components/RichTextEditor'));
const MAX_FILE = 5 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;
const EMPTY = { title: '', type: 'note', url: '', description: '', content: '', category: '', tags: [], priority: 'medium', personalContext: '' };

export default function ItemForm({ mode = 'create' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const editing = mode === 'edit';

  const [form, setForm] = useState(EMPTY);
  const [existing, setExisting] = useState([]); // attachments already saved
  const [files, setFiles] = useState([]);       // new files waiting to upload
  const [categories, setCategories] = useState([]);
  const [tagNames, setTagNames] = useState([]);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    categoriesApi.list().then((r) => setCategories(r.data)).catch(() => {});
    tagsApi.list().then((r) => setTagNames(r.data.map((t) => t.name))).catch(() => {});
  }, []);

  useEffect(() => {
    if (!editing) return;
    let alive = true;
    itemsApi.get(id)
      .then((r) => {
        if (!alive) return;
        const i = r.data;
        if (i.status === 'deleted') { setLoadError({ message: 'Restore this item from the recycle bin before editing it.' }); return; }
        setForm({ title: i.title, type: i.type, url: i.url || '', description: i.description || '', content: i.content || '', category: i.category?._id || '', tags: i.tags, priority: i.priority, personalContext: i.personalContext || '' });
        setExisting(i.attachments);
      })
      .catch((e) => alive && setLoadError(e))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [editing, id]);

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((er) => ({ ...er, [k]: '', form: '' })); };

  const addFiles = (e) => {
    const picked = [...e.target.files];
    e.target.value = '';
    const problems = [];
    const ok = [];
    picked.forEach((f) => {
      if (f.size > MAX_FILE) problems.push(`${f.name} is larger than 5 MB`);
      else if (existing.length + files.length + ok.length >= MAX_ATTACHMENTS) problems.push(`You can attach up to ${MAX_ATTACHMENTS} files per item`);
      else ok.push(f);
    });
    setFiles((cur) => [...cur, ...ok]);
    setErrors((er) => ({ ...er, files: problems.join('. ') }));
  };

  const removeExisting = async (a) => {
    try {
      const res = await itemsApi.removeAttachment(id, a._id);
      setExisting(res.data.attachments);
      toast.success('Attachment removed');
    } catch (e) { toast.error(e.message); }
  };

  const validate = () => {
    const er = {};
    if (editing) { if (!form.title.trim()) er.title = 'A title can’t be empty'; }
    else if (!form.title.trim() && !form.content && !form.url.trim()) er.title = 'Add a title, some content, or a link';
    if (form.type === 'link' && !form.url.trim()) er.url = 'Add the link you want to keep';
    if (form.url.trim() && !/^https?:\/\/\S+$/i.test(form.url.trim())) er.url = 'Start the link with http:// or https://';
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    if (Object.values(er).some(Boolean)) { setErrors(er); return; }

    const body = {
      title: form.title.trim() || undefined, type: form.type, url: form.url.trim() || (editing ? null : undefined),
      description: form.description.trim(), content: form.content, category: form.category || null,
      tags: form.tags, priority: form.priority, personalContext: form.personalContext.trim(),
    };
    if (!editing) { Object.keys(body).forEach((k) => (body[k] === undefined || body[k] === '' || body[k] === null) && delete body[k]); if (!form.tags.length) delete body.tags; }

    setSaving(true);
    try {
      const res = editing ? await itemsApi.update(id, body) : await itemsApi.create(body);
      const itemId = res.data._id;
      const failed = [];
      for (const f of files) {
        try { await itemsApi.uploadAttachment(itemId, f); } catch (err) { failed.push(`${f.name}: ${err.message}`); }
      }
      toast.success(editing ? 'Changes saved' : 'Saved to your library');
      if (failed.length) toast.error(`Saved, but some files didn’t upload. ${failed.join('; ')}`);
      navigate(`/app/items/${itemId}`);
    } catch (err) {
      const fe = fieldErrorsFromApi(err);
      setErrors({ ...fe, form: Object.keys(fe).length ? '' : err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-3xl space-y-4"><Skeleton className="h-8 w-1/2" /><Skeleton className="h-96" /></div>;
  if (loadError) return <div className="card mx-auto max-w-3xl"><ErrorState message={loadError.status === 404 ? 'This item doesn’t exist, or it isn’t yours.' : loadError.message} /></div>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to={editing ? `/app/items/${id}` : '/app/library'} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft aria-hidden size={16} />Back</Link>
      <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">{editing ? 'Edit item' : 'New item'}</h1>

      <form onSubmit={submit} noValidate className="card mt-5 space-y-5 p-5 sm:p-6">
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">Type</legend>
          <div className="flex flex-wrap gap-2">
            {ITEM_TYPES.map(({ value, label, icon: Icon }) => (
              <label key={value} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${form.type === value ? 'border-accent bg-accent-soft text-accent-dark' : 'border-line text-muted hover:text-ink'}`}>
                <input type="radio" name="type" value={value} checked={form.type === value} onChange={set('type')} className="sr-only" />
                <Icon aria-hidden size={14} />{label}
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Title" value={form.title} onChange={set('title')} error={errors.title} maxLength={200} placeholder="What do you want to remember?" />
        <Field label="Link" type="url" inputMode="url" value={form.url} onChange={set('url')} error={errors.url} placeholder="https://" />
        <Field label="Short description" value={form.description} onChange={set('description')} error={errors.description} maxLength={1000} placeholder="One line to jog your memory" />

        <Suspense fallback={<Skeleton className="h-56" />}>
          <RichTextEditor label="Notes" value={form.content} onChange={(html) => { setForm((f) => ({ ...f, content: html })); setErrors((er) => ({ ...er, content: '' })); }} />
        </Suspense>
        {errors.content && <p role="alert" className="-mt-3 text-sm text-danger">{errors.content}</p>}

        <div className="grid gap-5 sm:grid-cols-2">
          <Field as="select" label="Category" value={form.category} onChange={set('category')} error={errors.category}>
            <option value="">No category</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </Field>
          <Field as="select" label="Priority" value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Field>
        </div>

        <TagInput value={form.tags} onChange={(tags) => { setForm((f) => ({ ...f, tags })); setErrors((er) => ({ ...er, tags: '' })); }} suggestions={tagNames} error={errors.tags} />
        <Field label="Personal context" value={form.personalContext} onChange={set('personalContext')} error={errors.personalContext} placeholder="Where did you find it? Why does it matter to you?" />

        <fieldset>
          <legend className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold"><Paperclip aria-hidden size={15} />Attachments</legend>
          {(existing.length > 0 || files.length > 0) && (
            <ul className="mb-3 divide-y divide-line rounded-xl border border-line">
              {existing.map((a) => (
                <li key={a._id} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{a.name}</span><span className="text-muted">{formatBytes(a.size)}</span>
                  <button type="button" onClick={() => removeExisting(a)} aria-label={`Remove ${a.name}`} className="rounded p-1 text-muted hover:bg-danger-soft hover:text-danger"><X aria-hidden size={15} /></button>
                </li>
              ))}
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">{f.name} <span className="text-muted">(uploads when you save)</span></span><span className="text-muted">{formatBytes(f.size)}</span>
                  <button type="button" onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`} className="rounded p-1 text-muted hover:bg-danger-soft hover:text-danger"><X aria-hidden size={15} /></button>
                </li>
              ))}
            </ul>
          )}
          <input id="file-input" type="file" multiple accept="application/pdf,image/png,image/jpeg,image/gif,image/webp,text/plain,.txt" onChange={addFiles} aria-label="Add attachments"
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3.5 file:py-2 file:text-sm file:font-semibold file:text-accent-dark hover:file:bg-accent/20" />
          {errors.files ? <p role="alert" className="mt-1.5 text-sm text-danger">{errors.files}</p> : <p className="mt-1.5 text-sm text-muted">PDF, PNG, JPG, GIF, WebP or text. Up to {MAX_ATTACHMENTS} files, 5 MB each.</p>}
        </fieldset>

        {errors.form && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{errors.form}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Button variant="ghost" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Save item'}</Button>
        </div>
      </form>
    </div>
  );
}
