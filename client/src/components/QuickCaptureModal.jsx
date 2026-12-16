import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import Modal from './ui/Modal';
import Field from './ui/Field';
import Button from './ui/Button';
import { ITEM_TYPES, PRIORITIES } from '../constants/itemTypes';
import { categoriesApi, itemsApi } from '../services/endpoints';
import { useToast } from '../context/ToastContext';
import { fieldErrorsFromApi } from '../utils/validators';

const EMPTY = { title: '', type: 'note', url: '', text: '', category: '', tags: '', priority: 'medium', personalContext: '' };

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Plain text typed in the box becomes simple paragraphs (the server sanitises HTML anyway).
const textToHtml = (text) => text.trim().split(/\n{2,}/).map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('');

export default function QuickCaptureModal({ open, onClose, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [more, setMore] = useState(false);
  const [categories, setCategories] = useState([]);
  const titleRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setForm(EMPTY); setErrors({}); setMore(false);
    const t = setTimeout(() => titleRef.current?.focus(), 60);
    categoriesApi.list().then((res) => setCategories(res.data)).catch(() => setCategories([]));
    return () => clearTimeout(t);
  }, [open]);

  const set = (key) => (e) => { setForm((f) => ({ ...f, [key]: e.target.value })); setErrors((er) => ({ ...er, [key]: '', form: '' })); };

  const validate = () => {
    const er = {};
    if (!form.title.trim() && !form.text.trim() && !form.url.trim()) er.form = 'Add a title, some text, or a link to save.';
    if (form.type === 'link' && !form.url.trim()) er.url = 'Add the link you want to keep';
    if (form.url.trim() && !/^https?:\/\/\S+$/i.test(form.url.trim())) er.url = 'Start the link with http:// or https://';
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    if (Object.values(er).some(Boolean)) { setErrors(er); return; }

    const body = { type: form.type, priority: form.priority };
    if (form.title.trim()) body.title = form.title.trim();
    if (form.url.trim()) body.url = form.url.trim();
    if (form.text.trim()) body.content = textToHtml(form.text);
    if (form.category) body.category = form.category;
    if (form.personalContext.trim()) body.personalContext = form.personalContext.trim();
    const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (tags.length) body.tags = tags;

    setSaving(true);
    try {
      await itemsApi.create(body);
      toast.success('Saved to your library');
      onCreated?.();
      onClose();
    } catch (err) {
      const fieldErrors = fieldErrorsFromApi(err);
      setErrors({ ...fieldErrors, form: Object.keys(fieldErrors).length ? '' : err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Quick capture">
      <form onSubmit={submit} noValidate className="space-y-4">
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

        <Field ref={titleRef} label="Title" value={form.title} onChange={set('title')} error={errors.title} maxLength={200} placeholder="What do you want to remember?" />
        {(form.type === 'link' || form.url) && (
          <Field label="Link" type="url" inputMode="url" value={form.url} onChange={set('url')} error={errors.url} placeholder="https://" />
        )}
        <Field as="textarea" rows={4} label="Notes" value={form.text} onChange={set('text')} error={errors.content} placeholder="Why does this matter? Key takeaways…" />

        <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex items-center gap-1 text-sm font-semibold text-accent-dark">
          <ChevronDown aria-hidden size={16} className={`transition-transform ${more ? 'rotate-180' : ''}`} />
          {more ? 'Fewer options' : 'More options'}
        </button>

        {more && (
          <div className="space-y-4">
            {form.type !== 'link' && (
              <Field label="Link (optional)" type="url" inputMode="url" value={form.url} onChange={set('url')} error={errors.url} placeholder="https://" />
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field as="select" label="Category" value={form.category} onChange={set('category')} error={errors.category}>
                <option value="">No category</option>
                {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </Field>
              <Field as="select" label="Priority" value={form.priority} onChange={set('priority')}>
                {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </Field>
            </div>
            <Field label="Tags" value={form.tags} onChange={set('tags')} error={errors.tags} hint="Separate with commas, e.g. react, interview" />
            <Field label="Personal context" value={form.personalContext} onChange={set('personalContext')} error={errors.personalContext} placeholder="Where did you find it? What prompted it?" />
          </div>
        )}

        {errors.form && <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">{errors.form}</p>}

        <div className="flex items-center justify-between gap-2 pt-1">
          <Link to="/app/items/new" onClick={onClose} className="text-sm font-semibold text-accent-dark hover:underline">Open full editor</Link>
          <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={saving}>Save item</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
